from typing import Literal, Optional
from pydantic import BaseModel, Field


class JournalAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=4000, description="Teks jurnal muhasabah pengguna")
    mood_hint: Optional[str] = Field(default=None, max_length=50, description="Petunjuk emosi awal (opsional)")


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


class JournalAnalyzeResponse(BaseModel):
    risk_level: Literal["ringan", "krisis"]
    triage_reason: str
    stop_self_reflection: bool
    analysis_card: Optional[AnalysisCard] = None
    empathic_message: Optional[str] = None
    help_resources: list[HelpResource] = Field(default_factory=list)
    suggested_tadabbur_query: Optional[str] = None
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
