export type RiskLevel = "ringan" | "krisis";
export type JournalRiskLevel = "aman" | "waspada" | "risiko_tinggi" | "krisis";
export type JournalTrend = "membaik" | "stabil" | "meningkat";

export interface JournalHistorySignal {
  risk_level: JournalRiskLevel;
  risk_score: number;
}

export interface CumulativeJournalStatus {
  cumulative_level: JournalRiskLevel;
  cumulative_score: number;
  entries_counted: number;
  trend: JournalTrend;
  summary_note: string;
  recommendation: string;
}

export interface AnalysisCard {
  primary_emotion: string;
  thought_pattern: string;
  islamic_reframing: string;
  tafakkur_guide: string;
}

export interface HelpResource {
  id: string;
  name: string;
  category: string;
  description: string;
  contact: string;
  availability: string;
  last_verified: string;
}

export interface JournalAnalyzeResponse {
  risk_level: JournalRiskLevel | "ringan";
  risk_score?: number;
  triage_reason: string;
  triage_source?: string;
  is_off_topic?: boolean;
  stop_self_reflection: boolean;
  analysis_card: AnalysisCard | null;
  empathic_message: string | null;
  help_resources: HelpResource[];
  suggested_tadabbur_query: string | null;
  cumulative_status?: CumulativeJournalStatus | null;
  disclaimer: string;
}

export interface TadabburItem {
  id: string;
  type: "quran" | "hadith" | "dua";
  title: string;
  arabic_text: string;
  translation_id: string;
  emotion_tags: string[];
  reflection_note: string;
  source_metadata: {
    reference: string;
    authenticity: string;
    verification_status: string;
    verified_by: string;
    api_source?: string | null;
  };
}

export interface TadabburSearchResponse {
  query: string;
  total_found: number;
  results: TadabburItem[];
  note: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TadabburChatResponse {
  risk_level: RiskLevel;
  stop_self_reflection: boolean;
  reply: string;
  generation_mode:
    | "llm_api"
    | "free_llm_api"
    | "rag_composer_lokal"
    | "safety_guardrail";
  sources: TadabburItem[];
  help_resources: HelpResource[];
  disclaimer: string;
}

export interface EducationArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string[];
  references: string[];
}

export interface JournalHistoryEntry {
  id: string;
  created_at: string;
  mood_hint: string;
  text: string;
  response: JournalAnalyzeResponse;
}

export interface UserProfile {
  id: string;
  display_name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  user: UserProfile;
  message: string;
}

export interface JournalHistoryResponse {
  entries: JournalHistoryEntry[];
  cumulative_status?: CumulativeJournalStatus | null;
}

export interface SavedTadabburMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  generation_mode?: TadabburChatResponse["generation_mode"] | null;
  sources: TadabburItem[];
  help_resources: HelpResource[];
  stop_self_reflection: boolean;
  disclaimer?: string | null;
}

export interface TadabburHistoryResponse {
  messages: SavedTadabburMessage[];
}

export interface TrackerLogEntry {
  date: string;
  mood_score: number;
  sleep_quality: "Kurang" | "Cukup" | "Baik";
  mindful_wudhu: boolean;
  gratitude_note: string;
}
