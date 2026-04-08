"""
OCR Service Module
Image text extraction using EasyOCR/Tesseract + Translation
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
import logging
import io
import time
from typing import Optional

from database import get_db
from models import User, TranslationHistory
from translation import translate, detect_language, LANGUAGE_CODE_TO_NAME
from auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

# Max image size: 5MB
MAX_IMAGE_SIZE = 5 * 1024 * 1024
ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def validate_image(file: UploadFile, content: bytes) -> None:
    """Validate image file type and size"""
    import os
    ext = os.path.splitext(file.filename or "")[1].lower()

    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported image type '{ext}'. Allowed: {', '.join(ALLOWED_IMAGE_EXTENSIONS)}"
        )

    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image too large. Maximum size is {MAX_IMAGE_SIZE // (1024*1024)}MB"
        )


def extract_text_easyocr(image_bytes: bytes) -> str:
    """Extract text from image using EasyOCR"""
    try:
        import easyocr
        import numpy as np
        from PIL import Image

        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_array = np.array(img)

        # Initialize EasyOCR with English + common Indian scripts
        reader = easyocr.Reader(
            ["en", "hi"],  # Add more language codes as needed
            gpu=False,  # Set True if GPU available
            verbose=False,
        )
        results = reader.readtext(img_array, detail=0, paragraph=True)
        return "\n".join(results)

    except ImportError:
        logger.warning("EasyOCR not available, trying Tesseract")
        return extract_text_tesseract(image_bytes)
    except Exception as e:
        logger.error(f"EasyOCR failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"OCR processing failed: {e}"
        )


def extract_text_tesseract(image_bytes: bytes) -> str:
    """Extract text from image using Tesseract OCR"""
    try:
        import pytesseract
        from PIL import Image, ImageEnhance, ImageFilter

        img = Image.open(io.BytesIO(image_bytes))

        # Pre-process image for better OCR accuracy
        img = img.convert("L")  # Convert to grayscale
        img = img.filter(ImageFilter.MedianFilter())  # Noise removal
        enhancer = ImageEnhance.Contrast(img)
        img = enhancer.enhance(2.0)  # Increase contrast

        # Configure tesseract for better accuracy
        custom_config = r"--oem 3 --psm 6"
        text = pytesseract.image_to_string(img, config=custom_config)
        return text.strip()

    except ImportError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OCR service not available. Please install EasyOCR or Tesseract."
        )
    except Exception as e:
        logger.error(f"Tesseract OCR failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"OCR processing failed: {e}"
        )


def extract_text_from_image(image_bytes: bytes) -> str:
    """
    Extract text from image, trying EasyOCR first then Tesseract as fallback.
    Returns cleaned extracted text.
    """
    text = extract_text_easyocr(image_bytes)

    if not text or not text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No text could be extracted from the image. Please ensure the image contains clear, readable text."
        )

    return text.strip()


@router.post("/translate/image")
async def translate_image(
    file: UploadFile = File(...),
    source_language: Optional[str] = Form(None),
    target_language: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Extract text from an image using OCR and translate it.
    Supports PNG, JPG, JPEG, WEBP, BMP formats.
    """
    start_time = time.time()

    # Read and validate image
    content = await file.read()
    validate_image(file, content)

    # Validate target language
    if target_language not in LANGUAGE_CODE_TO_NAME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported target language: {target_language}"
        )

    # Extract text from image
    extracted_text = extract_text_from_image(content)
    logger.info(f"Extracted {len(extracted_text)} characters from image")

    # Auto-detect language from extracted text
    source_lang = source_language or detect_language(extracted_text[:500])

    # Translate extracted text
    try:
        translated_text = translate(extracted_text, source_lang, target_language)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    processing_time = round(time.time() - start_time, 3)

    # Save to history
    history_entry = TranslationHistory(
        user_id=current_user.id,
        input_text=extracted_text[:5000],
        translated_text=translated_text[:5000],
        source_language=source_lang,
        target_language=target_language,
        translation_type="image",
        file_name=file.filename,
    )
    db.add(history_entry)
    db.commit()

    return {
        "original_filename": file.filename,
        "extracted_text": extracted_text,
        "translated_text": translated_text,
        "source_language": source_lang,
        "target_language": target_language,
        "processing_time": processing_time,
    }