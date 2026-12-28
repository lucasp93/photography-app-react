import os
import re
import uuid
from io import BytesIO
from pathlib import Path

from django.conf import settings
from google.cloud import storage
from PIL import Image, ImageOps

MAX_IMAGE_DIMENSION = 2400
WEBP_QUALITY = 85


def compress_image_for_web(
    uploaded_file,
    max_dimension: int = MAX_IMAGE_DIMENSION,
    quality: int = WEBP_QUALITY,
):
    """
    Optimize an uploaded image for web display:
    - Applies EXIF orientation and strips metadata
    - Downscales images larger than `max_dimension` on their longest edge (no upscaling)
    - Encodes static images to WebP while preserving animated images as-is
    Returns `(file_obj, extension, content_type)`.
    """
    if hasattr(uploaded_file, "seek"):
        uploaded_file.seek(0)

    raw_ext = Path(getattr(uploaded_file, "name", "") or "").suffix.lower()
    clean_ext = re.sub(r"[^.a-z0-9]", "", raw_ext)[:10] or ".jpg"
    if clean_ext == ".":
        clean_ext = ".jpg"
    fallback_type = getattr(uploaded_file, "content_type", None) or "image/jpeg"

    with Image.open(uploaded_file) as img:
        if getattr(img, "is_animated", False) and getattr(img, "n_frames", 1) > 1:
            if hasattr(uploaded_file, "seek"):
                uploaded_file.seek(0)
            return uploaded_file, clean_ext, fallback_type

        oriented = ImageOps.exif_transpose(img)

        has_alpha = oriented.mode in ("RGBA", "LA") or (
            oriented.mode == "P" and "transparency" in oriented.info
        )
        target_mode = "RGBA" if has_alpha else "RGB"
        if oriented.mode != target_mode:
            oriented = oriented.convert(target_mode)

        oriented.thumbnail(
            (max_dimension, max_dimension),
            Image.Resampling.LANCZOS,
        )

        output = BytesIO()
        oriented.save(output, format="WEBP", quality=quality, method=6)
        output.seek(0)
        return output, ".webp", "image/webp"


def upload_photo_to_gcs(uploaded_file, album_id=None, folder: str = "photos") -> str:
    """Compress and upload a Django UploadedFile to GCS and return its public URL."""
    bucket_name = (
        getattr(settings, "GCS_BUCKET_NAME", "") or os.getenv("GCS_BUCKET_NAME", "")
    ).strip()
    if not bucket_name:
        raise ValueError(
            "GCS_BUCKET_NAME is not configured. Set GCS_BUCKET_NAME in environment variables."
        )

    optimized_stream, ext, content_type = compress_image_for_web(uploaded_file)

    target_folder = f"{folder}/album_{album_id}" if album_id else folder
    blob_name = f"{target_folder}/{uuid.uuid4().hex}{ext}"

    client = storage.Client()
    bucket = client.bucket(bucket_name)
    blob = bucket.blob(blob_name)
    blob.cache_control = "public, max-age=31536000, immutable"
    blob.upload_from_file(optimized_stream, content_type=content_type)

    return f"https://storage.googleapis.com/{bucket_name}/{blob_name}"
