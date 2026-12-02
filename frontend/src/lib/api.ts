import {
  FALLBACK_EDUCATION,
  FALLBACK_HELP_DIRECTORY,
} from "@/data/staticContent";
import {
  ChatMessage,
  EducationArticle,
  HelpResource,
  JournalAnalyzeResponse,
  TadabburChatResponse,
  TadabburSearchResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export async function chatTadabbur(
  messages: ChatMessage[],
  topK = 3
): Promise<TadabburChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tadabbur/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, top_k: topK }),
  });
  if (!res.ok) {
    throw new Error(`Gagal menghubungi layanan chat Tadabbur (${res.status})`);
  }
  return (await res.json()) as TadabburChatResponse;
}

export async function analyzeJournal(
  text: string,
  moodHint?: string
): Promise<JournalAnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/v1/journal/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, mood_hint: moodHint || null }),
  });
  if (!res.ok) {
    throw new Error(`Gagal menganalisis jurnal (${res.status})`);
  }
  return (await res.json()) as JournalAnalyzeResponse;
}

export async function searchTadabbur(
  query: string,
  topK = 3
): Promise<TadabburSearchResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tadabbur/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, top_k: topK }),
  });
  if (!res.ok) {
    throw new Error(`Gagal mencari konten tadabbur (${res.status})`);
  }
  return (await res.json()) as TadabburSearchResponse;
}

export async function fetchEducationArticles(): Promise<EducationArticle[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/education`, {
      cache: "no-store",
    });
    if (!res.ok) return FALLBACK_EDUCATION;
    return (await res.json()) as EducationArticle[];
  } catch {
    return FALLBACK_EDUCATION;
  }
}

export async function fetchHelpDirectory(): Promise<HelpResource[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/help-directory`, {
      cache: "no-store",
    });
    if (!res.ok) return FALLBACK_HELP_DIRECTORY;
    return (await res.json()) as HelpResource[];
  } catch {
    return FALLBACK_HELP_DIRECTORY;
  }
}
