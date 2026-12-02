import json
from pathlib import Path
from fastapi import APIRouter
from app.schemas import EducationArticle, HelpResource
from app.services.safety_guardrails import load_help_directory

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

router = APIRouter(prefix="/api/v1", tags=["Content & Directory"])


@router.get("/education", response_model=list[EducationArticle])
def get_education_articles() -> list[EducationArticle]:
    """Mengembalikan daftar materi edukasi kesehatan mental Islami."""
    with open(DATA_DIR / "education.json", "r", encoding="utf-8") as f:
        items = json.load(f)
    return [EducationArticle(**item) for item in items]


@router.get("/help-directory", response_model=list[HelpResource])
def get_help_directory() -> list[HelpResource]:
    """Mengembalikan direktori layanan bantuan profesional & darurat."""
    return load_help_directory()
