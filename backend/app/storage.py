from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import Any, Optional
from uuid import uuid4

from .config import Settings
from .schemas import StoredRecordSummary


class HybridJSONStore:
    """In-memory store backed by local JSON files and local uploaded image files."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.data_dir: Path = settings.data_path
        self.uploads_dir: Path = settings.uploads_path
        self.records_file: Path = self.data_dir / "records.json"
        self._lock = threading.Lock()
        self._records: list[dict[str, Any]] = []
        self._ensure_initialized()

    def _ensure_initialized(self) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        if self.records_file.exists():
            try:
                raw = json.loads(self.records_file.read_text(encoding="utf-8"))
                if isinstance(raw, list):
                    self._records = raw
            except (json.JSONDecodeError, OSError):
                self._records = []
        else:
            self._flush()

    def _flush(self) -> None:
        tmp_path = self.records_file.with_suffix(".json.tmp")
        tmp_path.write_text(json.dumps(self._records, indent=2, ensure_ascii=False), encoding="utf-8")
        tmp_path.replace(self.records_file)

    def save_upload(self, filename: str, content: bytes) -> tuple[str, str]:
        """Persist uploaded file locally and return (saved_filename, relative_url)."""
        safe_ext = Path(filename).suffix.lower()
        if safe_ext not in {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}:
            safe_ext = ".bin"
        saved_name = f"{uuid4().hex}{safe_ext}"
        dest = self.uploads_dir / saved_name
        dest.write_bytes(content)
        return saved_name, f"/uploads/{saved_name}"

    def save_record(
        self,
        record_id: str,
        module: str,
        title: str,
        summary: str,
        analysis_mode: str,
        created_at: str,
        payload: dict[str, Any],
        image_url: Optional[str] = None,
    ) -> StoredRecordSummary:
        entry = {
            "record_id": record_id,
            "module": module,
            "title": title,
            "summary": summary,
            "analysis_mode": analysis_mode,
            "created_at": created_at,
            "image_url": image_url,
            "payload": payload,
        }
        with self._lock:
            self._records.insert(0, entry)
            # Keep store bounded to 200 most recent records for snappy memory/JSON IO
            if len(self._records) > 200:
                self._records = self._records[:200]
            self._flush()
        return StoredRecordSummary(**entry)

    def list_records(self, module: Optional[str] = None, limit: int = 50) -> list[StoredRecordSummary]:
        with self._lock:
            items = self._records
            if module:
                items = [r for r in items if r.get("module") == module]
            return [StoredRecordSummary(**r) for r in items[:limit]]

    def get_record(self, record_id: str) -> Optional[StoredRecordSummary]:
        with self._lock:
            for r in self._records:
                if r.get("record_id") == record_id:
                    return StoredRecordSummary(**r)
        return None

    def delete_record(self, record_id: str) -> bool:
        with self._lock:
            before = len(self._records)
            self._records = [r for r in self._records if r.get("record_id") != record_id]
            if len(self._records) < before:
                self._flush()
                return True
            return False

    def stats(self) -> dict[str, Any]:
        with self._lock:
            by_module: dict[str, int] = {}
            for r in self._records:
                m = r.get("module", "unknown")
                by_module[m] = by_module.get(m, 0) + 1
            upload_count = len(list(self.uploads_dir.glob("*"))) if self.uploads_dir.exists() else 0
            return {
                "total_records": len(self._records),
                "records_by_module": by_module,
                "uploaded_files_count": upload_count,
                "storage_path": str(self.records_file),
            }
