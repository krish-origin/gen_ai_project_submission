"""Utilities for parsing uploaded images and safety/site documents."""

import base64
import io
from typing import Optional, Tuple
from fastapi import UploadFile
from pypdf import PdfReader


MAX_DOC_CHARS = 6000
TEXT_EXTENSIONS = {".txt", ".md", ".csv", ".json", ".log", ".yaml", ".yml"}


async def encode_upload_image(image_file: Optional[UploadFile]) -> Optional[Tuple[str, str]]:
    """Read an uploaded image file and return (mime_type, base64_string)."""
    if not image_file or not image_file.filename:
        return None
    raw = await image_file.read()
    if not raw:
        return None
    mime = image_file.content_type or "image/jpeg"
    if not mime.startswith("image/"):
        mime = "image/jpeg"
    encoded = base64.b64encode(raw).decode("utf-8")
    return mime, encoded


async def extract_document_text(document: Optional[UploadFile]) -> Optional[Tuple[str, str]]:
    """Extract readable text from uploaded PDF, TXT, MD, CSV, or JSON safety documents."""
    if not document or not document.filename:
        return None

    filename = document.filename
    raw = await document.read()
    if not raw:
        return filename, ""

    lower = filename.lower()
    extracted = ""

    if lower.endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(raw))
            pages = [page.extract_text() or "" for page in reader.pages[:12]]
            extracted = "\n".join(pages).strip()
        except Exception as exc:
            extracted = f"[PDF uploaded: {filename}; text extraction error: {exc}]"
    elif any(lower.endswith(ext) for ext in TEXT_EXTENSIONS) or (
        document.content_type and document.content_type.startswith("text/")
    ):
        extracted = raw.decode("utf-8", errors="replace").strip()
    else:
        extracted = raw.decode("utf-8", errors="replace").strip()
        if not extracted or "\x00" in extracted[:200]:
            extracted = f"[Binary document uploaded: {filename}, {len(raw)} bytes]"

    if len(extracted) > MAX_DOC_CHARS:
        extracted = extracted[:MAX_DOC_CHARS] + "\n...[truncated]"

    return filename, extracted
