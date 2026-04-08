"""
Pydantic Schemas
Request/Response validation models for all API endpoints
"""

from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List
from datetime import datetime
import re


# ─── Auth Schemas ────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

    @validator("username")
    def username_alphanumeric(cls, v):
        if not re.match(r"^[a-zA-Z0-9_]+$", v):
            raise ValueError("Username must be alphanumeric (letters, numbers, underscores)")
        return v

    @validator("password")
    def password_strength(cls, v):
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[0-9]", v):
            raise ValueError("Password must contain at least one digit")
        return v

    class Config:
        json_schema_extra = {
            "example": {
                "username": "johndoe",
                "email": "john@example.com",
                "password": "SecurePass123"
            }
        }


class UserLogin(BaseModel):
    email: EmailStr
    password: str

    class Config:
        json_schema_extra = {
            "example": {
                "email": "john@example.com",
                "password": "SecurePass123"
            }
        }


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


# ─── Translation Schemas ──────────────────────────────────────────────────────

class TranslationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    source_language: Optional[str] = Field(None, description="Leave empty for auto-detection")
    target_language: str = Field(..., description="Target language code")

    class Config:
        json_schema_extra = {
            "example": {
                "text": "Hello, how are you?",
                "source_language": "eng_Latn",
                "target_language": "hin_Deva"
            }
        }


class MultiTranslationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    source_language: Optional[str] = None
    target_languages: List[str] = Field(..., min_items=1, max_items=10)

    class Config:
        json_schema_extra = {
            "example": {
                "text": "Hello",
                "source_language": "eng_Latn",
                "target_languages": ["hin_Deva", "tel_Telu", "tam_Taml"]
            }
        }


class TranslationResponse(BaseModel):
    translated_text: str
    source_language: str
    target_language: str
    detected_language: Optional[str] = None
    processing_time: Optional[float] = None


class MultiTranslationResult(BaseModel):
    language_code: str
    language_name: str
    translated_text: str


class MultiTranslationResponse(BaseModel):
    source_text: str
    source_language: str
    results: List[MultiTranslationResult]
    processing_time: Optional[float] = None


# ─── History Schemas ──────────────────────────────────────────────────────────

class HistoryItem(BaseModel):
    id: int
    input_text: str
    translated_text: str
    source_language: str
    target_language: str
    translation_type: str
    detected_language: Optional[str] = None
    file_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class HistoryResponse(BaseModel):
    items: List[HistoryItem]
    total: int
    page: int
    page_size: int


class DeleteResponse(BaseModel):
    message: str
    id: int


# ─── Language Schemas ─────────────────────────────────────────────────────────

class LanguageInfo(BaseModel):
    code: str
    name: str
    native_name: str
    script: str


class SupportedLanguagesResponse(BaseModel):
    languages: List[LanguageInfo]
    total: int
