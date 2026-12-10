import re
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


JournalRiskLevel = Literal["aman", "waspada", "risiko_tinggi", "krisis"]


class JournalHistorySignal(BaseModel):
    risk_level: JournalRiskLevel
    risk_score: int = Field(..., ge=0, le=100)


class JournalAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=4000, description="Teks jurnal muhasabah pengguna")
    mood_hint: Optional[str] = Field(default=None, max_length=50, description="Petunjuk emosi awal (opsional)")
    recent_history: list[JournalHistorySignal] = Field(
        default_factory=list,
        max_length=10,
        description="Ringkasan skor & level riwayat jurnal sebelumnya (dari terlama ke terbaru)",
    )


class AnalysisCard(BaseModel):
    primary_emotion: str
    thought_pattern: str
    islamic_reframing: str
    tafakkur_guide: str


class HelpResource(BaseModel):
    id: str
    name: str
    category: str
    description: str
    contact: str
    availability: str
    last_verified: str


class CumulativeJournalStatus(BaseModel):
    cumulative_level: JournalRiskLevel
    cumulative_score: int = Field(..., ge=0, le=100)
    entries_counted: int = Field(..., ge=1)
    trend: Literal["membaik", "stabil", "meningkat"]
    summary_note: str
    recommendation: str


class JournalAnalyzeResponse(BaseModel):
    risk_level: JournalRiskLevel
    risk_score: int = Field(..., ge=0, le=100)
    triage_reason: str
    triage_source: str
    is_off_topic: bool = False
    stop_self_reflection: bool
    analysis_card: Optional[AnalysisCard] = None
    empathic_message: Optional[str] = None
    help_resources: list[HelpResource] = Field(default_factory=list)
    suggested_tadabbur_query: Optional[str] = None
    cumulative_status: Optional[CumulativeJournalStatus] = None
    disclaimer: str


class TadabburSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=300, description="Kata kunci emosi atau keadaan hati")
    top_k: int = Field(default=3, ge=1, le=10)


class SourceMetadata(BaseModel):
    reference: str
    authenticity: str
    verification_status: str
    verified_by: str
    api_source: Optional[str] = None


class TadabburItem(BaseModel):
    id: str
    type: Literal["quran", "hadith", "dua"]
    title: str
    arabic_text: str
    translation_id: str
    emotion_tags: list[str]
    reflection_note: str
    source_metadata: SourceMetadata


class TadabburSearchResponse(BaseModel):
    query: str
    total_found: int
    results: list[TadabburItem]
    note: str


class TadabburSyncResponse(BaseModel):
    status: str
    total_items: int
    sources_used: list[str]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)


class TadabburChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(..., min_length=1, max_length=20)
    top_k: int = Field(default=3, ge=1, le=5)


class TadabburChatResponse(BaseModel):
    risk_level: Literal["ringan", "krisis"]
    stop_self_reflection: bool
    reply: str
    generation_mode: Literal[
        "llm_api",
        "free_llm_api",
        "rag_composer_lokal",
        "safety_guardrail",
    ]
    sources: list[TadabburItem] = Field(default_factory=list)
    help_resources: list[HelpResource] = Field(default_factory=list)
    disclaimer: str


class EducationArticle(BaseModel):
    id: str
    title: str
    category: str
    summary: str
    content: list[str]
    references: list[str]


_EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


class RegisterRequest(BaseModel):
    display_name: str = Field(..., min_length=2, max_length=50)
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("display_name")
    @classmethod
    def _clean_text(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Minimal 2 karakter.")
        return cleaned

    @field_validator("email")
    @classmethod
    def _validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not _EMAIL_REGEX.match(normalized):
            raise ValueError("Format email tidak valid.")
        return normalized

    @field_validator("password")
    @classmethod
    def _validate_password(cls, value: str) -> str:
        if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
            raise ValueError("Kata sandi harus mengandung minimal 1 huruf dan 1 angka.")
        return value


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UpdatePreferencesRequest(BaseModel):
    display_name: str = Field(..., min_length=2, max_length=50)

    @field_validator("display_name")
    @classmethod
    def _clean_pref_text(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Minimal 2 karakter.")
        return cleaned


class UserPublic(BaseModel):
    id: str
    display_name: str
    email: str
    created_at: str


class AuthResponse(BaseModel):
    user: UserPublic
    message: str


class SavedJournalEntry(BaseModel):
    id: str
    created_at: str
    mood_hint: str
    text: str
    response: JournalAnalyzeResponse


class JournalHistoryResponse(BaseModel):
    entries: list[SavedJournalEntry]
    cumulative_status: Optional[CumulativeJournalStatus] = None


class SavedTadabburMessage(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: str
    generation_mode: Optional[
        Literal["llm_api", "free_llm_api", "rag_composer_lokal", "safety_guardrail"]
    ] = None
    sources: list[TadabburItem] = Field(default_factory=list)
    help_resources: list[HelpResource] = Field(default_factory=list)
    stop_self_reflection: bool = False
    disclaimer: Optional[str] = None


class TadabburHistoryResponse(BaseModel):
    messages: list[SavedTadabburMessage]
