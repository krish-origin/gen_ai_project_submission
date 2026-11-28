from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Optional

from PIL import Image, ImageStat, UnidentifiedImageError


@dataclass
class ImageInspection:
    valid: bool
    width: int = 0
    height: int = 0
    format: str = ""
    mime_type: str = "image/jpeg"
    quality_status: str = "clear"
    brightness: float = 128.0
    contrast: float = 40.0
    notes: str = ""


def inspect_image_bytes(data: Optional[bytes], filename: Optional[str] = None) -> ImageInspection:
    """Validate uploaded image bytes and extract resolution/lighting diagnostics."""
    if not data:
        return ImageInspection(
            valid=False,
            quality_status="no_image",
            notes="No image file was provided.",
        )

    if len(data) < 64:
        return ImageInspection(
            valid=False,
            quality_status="unrelated_or_unusable",
            notes="Uploaded file is too small or empty to be a valid construction photograph.",
        )

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            fmt = (img.format or "JPEG").upper()
            rgb = img.convert("RGB")
            width, height = rgb.size
            gray = rgb.convert("L")
            stat = ImageStat.Stat(gray)
            brightness = float(stat.mean[0])
            contrast = float(stat.stddev[0])
    except (UnidentifiedImageError, OSError, ValueError):
        return ImageInspection(
            valid=False,
            quality_status="unrelated_or_unusable",
            notes=f"File '{filename or 'upload'}' is not a readable image (corrupted or unsupported format).",
        )

    mime_map = {
        "JPEG": "image/jpeg",
        "JPG": "image/jpeg",
        "PNG": "image/png",
        "WEBP": "image/webp",
        "BMP": "image/bmp",
        "GIF": "image/gif",
    }
    mime_type = mime_map.get(fmt, "image/jpeg")

    notes_parts: list[str] = [f"Resolution {width}x{height} ({fmt})."]
    quality_status = "clear"

    if width < 160 or height < 160:
        quality_status = "low_resolution"
        notes_parts.append("Very low resolution (<160px); fine defects or PPE details may not be discernible.")
    elif width < 320 or height < 320:
        quality_status = "incomplete_view"
        notes_parts.append("Moderate/small resolution; closer or higher-resolution capture recommended.")

    if brightness < 35:
        if quality_status == "clear":
            quality_status = "incomplete_view"
        notes_parts.append("Image is severely underexposed/dark.")
    elif brightness > 235:
        if quality_status == "clear":
            quality_status = "incomplete_view"
        notes_parts.append("Image is overexposed/washed out.")

    if contrast < 12:
        if quality_status == "clear":
            quality_status = "incomplete_view"
        notes_parts.append("Very low visual contrast (possible uniform wall, lens obstruction, or blur).")

    return ImageInspection(
        valid=True,
        width=width,
        height=height,
        format=fmt,
        mime_type=mime_type,
        quality_status=quality_status,
        brightness=round(brightness, 1),
        contrast=round(contrast, 1),
        notes=" ".join(notes_parts),
    )
