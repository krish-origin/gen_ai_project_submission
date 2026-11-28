from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from ..deps import get_store
from ..schemas import StoredRecordSummary
from ..storage import HybridJSONStore

router = APIRouter(prefix="/api/history", tags=["History & Storage"])


@router.get("", response_model=list[StoredRecordSummary])
def list_history(
    module: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    store: HybridJSONStore = Depends(get_store),
) -> list[StoredRecordSummary]:
    return store.list_records(module=module, limit=limit)


@router.get("/{record_id}", response_model=StoredRecordSummary)
def get_history_record(
    record_id: str,
    store: HybridJSONStore = Depends(get_store),
) -> StoredRecordSummary:
    rec = store.get_record(record_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return rec


@router.delete("/{record_id}")
def delete_history_record(
    record_id: str,
    store: HybridJSONStore = Depends(get_store),
) -> dict:
    deleted = store.delete_record(record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return {"deleted": True, "record_id": record_id}
