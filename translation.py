"""
Translation Module - Hybrid Engine
Primary:  Lingva Translate (free, no API key, uses Google Translate engine)
Fallback: MyMemory API (free, no key needed, 10K words/day)

No API keys, no signups, no credit cards required!
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import logging
import time
import os
import httpx
from typing import Optional

from database import get_db
from models import User, TranslationHistory
from schemas import (
    TranslationRequest, TranslationResponse,
    MultiTranslationRequest, MultiTranslationResponse, MultiTranslationResult,
    SupportedLanguagesResponse, LanguageInfo
)
from auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

# ─── Supported Languages ──────────────────────────────────────────────────────

SUPPORTED_LANGUAGES = [
    {"code": "eng_Latn", "name": "English",   "native_name": "English",       "script": "Latin"},
    {"code": "hin_Deva", "name": "Hindi",      "native_name": "हिंदी",          "script": "Devanagari"},
    {"code": "tel_Telu", "name": "Telugu",     "native_name": "తెలుగు",         "script": "Telugu"},
    {"code": "tam_Taml", "name": "Tamil",      "native_name": "தமிழ்",          "script": "Tamil"},
    {"code": "kan_Knda", "name": "Kannada",    "native_name": "ಕನ್ನಡ",          "script": "Kannada"},
    {"code": "mal_Mlym", "name": "Malayalam",  "native_name": "മലയാളം",         "script": "Malayalam"},
    {"code": "ben_Beng", "name": "Bengali",    "native_name": "বাংলা",          "script": "Bengali"},
    {"code": "mar_Deva", "name": "Marathi",    "native_name": "मराठी",          "script": "Devanagari"},
    {"code": "guj_Gujr", "name": "Gujarati",   "native_name": "ગુજરાતી",        "script": "Gujarati"},
    {"code": "pan_Guru", "name": "Punjabi",    "native_name": "ਪੰਜਾਬੀ",         "script": "Gurmukhi"},
    {"code": "ory_Orya", "name": "Odia",       "native_name": "ଓଡ଼ିଆ",          "script": "Odia"},
    {"code": "urd_Arab", "name": "Urdu",       "native_name": "اردو",           "script": "Arabic"},
    {"code": "asm_Beng", "name": "Assamese",   "native_name": "অসমীয়া",        "script": "Bengali"},
    {"code": "san_Deva", "name": "Sanskrit",   "native_name": "संस्कृतम्",      "script": "Devanagari"},
    {"code": "kok_Deva", "name": "Konkani",    "native_name": "कोंकणी",         "script": "Devanagari"},
    {"code": "snd_Arab", "name": "Sindhi",     "native_name": "سنڌي",          "script": "Arabic"},
    {"code": "kas_Arab", "name": "Kashmiri",   "native_name": "کٲشُر",         "script": "Arabic"},
    {"code": "mni_Mtei", "name": "Manipuri",   "native_name": "ꯃꯤꯇꯩꯂꯣꯟ",       "script": "Meitei"},
    {"code": "sat_Olck", "name": "Santali",    "native_name": "ᱥᱟᱱᱛᱟᱲᱤ",      "script": "Ol Chiki"},
    {"code": "brx_Deva", "name": "Bodo",       "native_name": "बड़ो",           "script": "Devanagari"},
    {"code": "doi_Deva", "name": "Dogri",      "native_name": "डोगरी",         "script": "Devanagari"},
    {"code": "mai_Deva", "name": "Maithili",   "native_name": "मैथिली",        "script": "Devanagari"},
    {"code": "npi_Deva", "name": "Nepali",     "native_name": "नेपाली",        "script": "Devanagari"},
]

LANGUAGE_CODE_TO_NAME = {lang["code"]: lang["name"] for lang in SUPPORTED_LANGUAGES}

LANGDETECT_TO_INDIC = {
    "en": "eng_Latn", "hi": "hin_Deva", "te": "tel_Telu", "ta": "tam_Taml",
    "kn": "kan_Knda", "ml": "mal_Mlym", "bn": "ben_Beng", "mr": "mar_Deva",
    "gu": "guj_Gujr", "pa": "pan_Guru", "or": "ory_Orya", "ur": "urd_Arab",
    "as": "asm_Beng", "sa": "san_Deva", "ne": "npi_Deva",
}

# ─── Language Code Maps ───────────────────────────────────────────────────────
# Google Translate language codes (used by Lingva engine)
# ✅ = Fully supported  ⚠️ = Limited  ❌ = Not supported (uses pivot)

LANG_CODE_MAP = {
    "eng_Latn": "en",    # ✅ English
    "hin_Deva": "hi",    # ✅ Hindi
    "tel_Telu": "te",    # ✅ Telugu
    "tam_Taml": "ta",    # ✅ Tamil
    "kan_Knda": "kn",    # ✅ Kannada
    "mal_Mlym": "ml",    # ✅ Malayalam
    "ben_Beng": "bn",    # ✅ Bengali
    "mar_Deva": "mr",    # ✅ Marathi
    "guj_Gujr": "gu",    # ✅ Gujarati
    "pan_Guru": "pa",    # ✅ Punjabi
    "ory_Orya": "or",    # ✅ Odia
    "urd_Arab": "ur",    # ✅ Urdu
    "asm_Beng": "as",    # ✅ Assamese
    "san_Deva": "sa",    # ✅ Sanskrit
    "npi_Deva": "ne",    # ✅ Nepali
    "kok_Deva": "gom",   # ✅ Konkani (Goan)
    "snd_Arab": "sd",    # ✅ Sindhi
    "kas_Arab": "ks",    # ✅ Kashmiri
    "mni_Mtei": "mni",   # ✅ Manipuri (Meitei) - added 2022
    "sat_Olck": "sat",   # ✅ Santali - added 2024
    "brx_Deva": "brx",   # ✅ Bodo - added 2024
    "doi_Deva": "hi",    # ⚠️ Dogri - not in Google Translate, uses Hindi as closest fallback
    "mai_Deva": "mai",   # ✅ Maithili - added 2022
}

# Multiple Lingva public instances for reliability
LINGVA_INSTANCES = [
    "https://lingva.ml",
    "https://lingva.thedaviddelta.com",
    "https://translate.plausibility.cloud",
]

MYMEMORY_API_URL = "https://api.mymemory.translated.net/get"


# ─── Lingva Translate (Primary) ───────────────────────────────────────────────

def _translate_lingva(text: str, source_lang: str, target_lang: str) -> str:
    """
    Translate using Lingva Translate public API.
    Tries multiple instances for reliability.
    """
    src = LANG_CODE_MAP.get(source_lang, "en")
    tgt = LANG_CODE_MAP.get(target_lang, "hi")

    # URL encode the text
    import urllib.parse
    encoded_text = urllib.parse.quote(text)

    for instance in LINGVA_INSTANCES:
        try:
            url = f"{instance}/api/v1/{src}/{tgt}/{encoded_text}"
            with httpx.Client(timeout=10.0) as client:
                response = client.get(url)
                if response.status_code == 200:
                    data = response.json()
                    translated = data.get("translation", "")
                    if translated:
                        logger.info(f"Lingva ({instance}): {source_lang}→{target_lang} ✓")
                        return translated.strip()
        except Exception as e:
            logger.warning(f"Lingva instance {instance} failed: {e}")
            continue

    raise RuntimeError("All Lingva instances failed")


# ─── MyMemory Fallback ────────────────────────────────────────────────────────

def _translate_mymemory(text: str, source_lang: str, target_lang: str) -> str:
    """Translate using MyMemory free API as fallback."""
    src = LANG_CODE_MAP.get(source_lang, "en")
    tgt = LANG_CODE_MAP.get(target_lang, "hi")
    email = os.getenv("MYMEMORY_EMAIL", "")

    params = {"q": text, "langpair": f"{src}|{tgt}"}
    if email:
        params["de"] = email

    with httpx.Client(timeout=15.0) as client:
        response = client.get(MYMEMORY_API_URL, params=params)
        response.raise_for_status()
        data = response.json()

    if data.get("responseStatus") == 200:
        translated = data["responseData"]["translatedText"]
        if translated and not translated.upper().startswith("PLEASE SELECT"):
            logger.info(f"MyMemory fallback: {source_lang}→{target_lang} ✓")
            return translated.strip()

    raise RuntimeError(f"MyMemory error: {data.get('responseDetails', 'Unknown')}")


# ─── Main Translate Function ──────────────────────────────────────────────────

def translate(text: str, source_lang: str, target_lang: str) -> str:
    """
    Translate using Lingva (primary) with MyMemory fallback.
    Indic→Indic pairs pivot through English automatically.
    """
    text = text.strip()

    # Indic → Indic: pivot through English
    if source_lang != "eng_Latn" and target_lang != "eng_Latn":
        en_text = translate(text, source_lang, "eng_Latn")
        return translate(en_text, "eng_Latn", target_lang)

    # Try Lingva first
    try:
        return _translate_lingva(text, source_lang, target_lang)
    except Exception as e:
        logger.warning(f"Lingva failed: {e} — falling back to MyMemory")

    # Fallback to MyMemory
    try:
        return _translate_mymemory(text, source_lang, target_lang)
    except Exception as e:
        raise RuntimeError(f"All translation engines failed: {e}")


# ─── Language Detection ───────────────────────────────────────────────────────

def detect_language(text: str) -> Optional[str]:
    """Detect language using langdetect library."""
    try:
        from langdetect import detect
        detected = detect(text)
        return LANGDETECT_TO_INDIC.get(detected, "eng_Latn")
    except Exception as e:
        logger.warning(f"Language detection failed: {e}")
        return "eng_Latn"


# ─── Translation Routes ───────────────────────────────────────────────────────

@router.post("/translate", response_model=TranslationResponse)
async def translate_text(
    request: TranslationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    start_time = time.time()

    if request.target_language not in LANGUAGE_CODE_TO_NAME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported target language: {request.target_language}"
        )

    detected_language = None
    source_lang = request.source_language

    if not source_lang:
        detected_language = detect_language(request.text)
        source_lang = detected_language
        logger.info(f"Auto-detected language: {detected_language}")
    elif source_lang not in LANGUAGE_CODE_TO_NAME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported source language: {source_lang}"
        )

    if source_lang == request.target_language:
        return TranslationResponse(
            translated_text=request.text,
            source_language=source_lang,
            target_language=request.target_language,
            detected_language=detected_language,
            processing_time=0.0,
        )

    try:
        translated = translate(request.text, source_lang, request.target_language)
    except RuntimeError as e:
        logger.error(f"Translation failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Translation error: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Translation failed. Please try again."
        )

    processing_time = round(time.time() - start_time, 3)

    db.add(TranslationHistory(
        user_id=current_user.id,
        input_text=request.text[:5000],
        translated_text=translated[:5000],
        source_language=source_lang,
        target_language=request.target_language,
        translation_type="text",
        detected_language=detected_language,
    ))
    db.commit()

    return TranslationResponse(
        translated_text=translated,
        source_language=source_lang,
        target_language=request.target_language,
        detected_language=detected_language,
        processing_time=processing_time,
    )


@router.post("/translate/multi", response_model=MultiTranslationResponse)
async def translate_multi(
    request: MultiTranslationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    start_time = time.time()

    invalid_langs = [l for l in request.target_languages if l not in LANGUAGE_CODE_TO_NAME]
    if invalid_langs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported languages: {', '.join(invalid_langs)}"
        )

    source_lang = request.source_language or detect_language(request.text)

    try:
        results = []
        for target_lang in request.target_languages:
            if target_lang == source_lang:
                translated = request.text
            else:
                translated = translate(request.text, source_lang, target_lang)

            results.append(MultiTranslationResult(
                language_code=target_lang,
                language_name=LANGUAGE_CODE_TO_NAME.get(target_lang, target_lang),
                translated_text=translated,
            ))

            db.add(TranslationHistory(
                user_id=current_user.id,
                input_text=request.text[:5000],
                translated_text=translated[:5000],
                source_language=source_lang,
                target_language=target_lang,
                translation_type="multi",
            ))

        db.commit()

    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(e))

    return MultiTranslationResponse(
        source_text=request.text,
        source_language=source_lang,
        results=results,
        processing_time=round(time.time() - start_time, 3),
    )


@router.get("/languages", response_model=SupportedLanguagesResponse)
async def get_supported_languages():
    languages = [LanguageInfo(**lang) for lang in SUPPORTED_LANGUAGES]
    return SupportedLanguagesResponse(languages=languages, total=len(languages))