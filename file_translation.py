"""
File Translation Module
Handles TXT, PDF, and DOCX file uploads and translation
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import StreamingResponse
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

# File size limits
FILE_SIZE_LIMITS = {
    "text/plain": 5 * 1024 * 1024,
    "application/pdf": 10 * 1024 * 1024,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": 10 * 1024 * 1024,
}

ALLOWED_EXTENSIONS = {".txt", ".pdf", ".docx"}


def validate_file(file: UploadFile, content: bytes) -> None:
    import os

    ext = os.path.splitext(file.filename or "")[1].lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'"
        )

    limit = 5 * 1024 * 1024

    if ext in [".pdf", ".docx"]:
        limit = 10 * 1024 * 1024

    if len(content) > limit:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large"
        )


def extract_text_from_txt(content: bytes) -> str:

    try:
        return content.decode("utf-8")

    except UnicodeDecodeError:

        return content.decode("latin-1")


def extract_text_from_pdf(content: bytes) -> str:

    import pdfplumber

    text_parts = []

    with pdfplumber.open(io.BytesIO(content)) as pdf:

        for page in pdf.pages:

            page_text = page.extract_text()

            if page_text:
                text_parts.append(page_text)

    text = "\n".join(text_parts)

    if not text.strip():
        raise HTTPException(status_code=422, detail="No text found in PDF")

    return text


def extract_text_from_docx(content: bytes) -> str:

    from docx import Document

    doc = Document(io.BytesIO(content))

    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]

    text = "\n".join(paragraphs)

    if not text.strip():
        raise HTTPException(status_code=422, detail="No text found in DOCX")

    return text


def chunk_text(text: str, max_chars: int = 1000) -> list:

    sentences = text.replace("\n", " ").split(". ")

    chunks = []

    current = []

    current_len = 0

    for sentence in sentences:

        sentence = sentence.strip()

        if not sentence:
            continue

        if current_len + len(sentence) > max_chars and current:

            chunks.append(". ".join(current))

            current = [sentence]

            current_len = len(sentence)

        else:

            current.append(sentence)

            current_len += len(sentence)

    if current:
        chunks.append(". ".join(current))

    return chunks


@router.post("/translate/file")
async def translate_file(
    file: UploadFile = File(...),
    source_language: Optional[str] = Form(None),
    target_language: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    start_time = time.time()

    content = await file.read()

    validate_file(file, content)

    import os

    ext = os.path.splitext(file.filename or "")[1].lower()

    if ext == ".txt":

        text = extract_text_from_txt(content)

    elif ext == ".pdf":

        text = extract_text_from_pdf(content)

    elif ext == ".docx":

        text = extract_text_from_docx(content)

    else:

        raise HTTPException(status_code=400, detail="Unsupported file")

    if target_language not in LANGUAGE_CODE_TO_NAME:

        raise HTTPException(status_code=400, detail="Unsupported language")

    source_lang = source_language or detect_language(text[:500])

    chunks = chunk_text(text)

    translated_chunks = []

    for chunk in chunks:

        if chunk.strip():

            translated = translate(chunk, source_lang, target_language)

            translated_chunks.append(translated)

    translated_text = "\n".join(translated_chunks)

    processing_time = round(time.time() - start_time, 3)

    db.add(
        TranslationHistory(
            user_id=current_user.id,
            input_text=text[:5000],
            translated_text=translated_text[:5000],
            source_language=source_lang,
            target_language=target_language,
            translation_type="file",
            file_name=file.filename,
        )
    )

    db.commit()

    return {
        "translated_text": translated_text,
        "processing_time": processing_time
    }


@router.post("/translate/file/download")
async def translate_and_download(
    file: UploadFile = File(...),
    source_language: Optional[str] = Form(None),
    target_language: str = Form(...),
):

    content = await file.read()

    validate_file(file, content)

    import os

    ext = os.path.splitext(file.filename or "")[1].lower()

    if ext == ".txt":
        text = extract_text_from_txt(content)

    elif ext == ".pdf":
        text = extract_text_from_pdf(content)

    elif ext == ".docx":
        text = extract_text_from_docx(content)

    else:
        raise HTTPException(status_code=400, detail="Unsupported file")

    source_lang = source_language or detect_language(text[:500])

    chunks = chunk_text(text)

    translated_chunks = [
        translate(chunk, source_lang, target_language)
        for chunk in chunks if chunk.strip()
    ]

    translated_text = "\n".join(translated_chunks)

    filename = f"translated_{file.filename}.txt"

    return StreamingResponse(
        io.BytesIO(translated_text.encode("utf-8")),
        media_type="text/plain",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )