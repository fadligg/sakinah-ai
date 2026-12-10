import {
  FALLBACK_EDUCATION,
  FALLBACK_HELP_DIRECTORY,
} from "@/data/staticContent";
import {
  AuthResponse,
  ChatMessage,
  EducationArticle,
  HelpResource,
  JournalAnalyzeResponse,
  JournalHistoryResponse,
  JournalHistorySignal,
  TadabburChatResponse,
  TadabburHistoryResponse,
  TadabburSearchResponse,
  UserProfile,
} from "./types";

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");

function getApiBase(): string {
  // Di production Vercel tanpa NEXT_PUBLIC_API_URL (atau bernilai "same-origin"),
  // gunakan path relatif "" agar melewati Next.js rewrite /api/v1/* (1 domain, cookie HttpOnly aman).
  if (RAW_API_URL === "same-origin") {
    return "";
  }
  if (RAW_API_URL) {
    if (typeof window !== "undefined" && window.location.hostname === "127.0.0.1") {
      return RAW_API_URL.replace("://localhost", "://127.0.0.1");
    }
    return RAW_API_URL;
  }
  if (process.env.NODE_ENV === "production") {
    return "";
  }
  if (typeof window !== "undefined" && window.location.hostname === "127.0.0.1") {
    return "http://127.0.0.1:8000";
  }
  return "http://localhost:8000";
}

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: string | Array<{ msg?: string }> };
    if (typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg;
    }
  } catch {
    // ignore parse failure
  }
  return fallback;
}

export async function registerUser(payload: {
  display_name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/auth/register`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, `Gagal mendaftar (${res.status})`));
  }
  return (await res.json()) as AuthResponse;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, `Gagal masuk (${res.status})`));
  }
  return (await res.json()) as AuthResponse;
}

export async function logoutUser(): Promise<void> {
  await fetch(`${getApiBase()}/api/v1/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  try {
    const res = await fetch(`${getApiBase()}/api/v1/auth/me`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as UserProfile;
  } catch {
    return null;
  }
}

export async function updatePreferences(payload: {
  display_name: string;
}): Promise<UserProfile> {
  const res = await fetch(`${getApiBase()}/api/v1/auth/preferences`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      display_name: payload.display_name,
    }),
  });
  if (!res.ok) {
    throw new Error(
      await extractErrorMessage(res, `Gagal memperbarui preferensi (${res.status})`)
    );
  }
  return (await res.json()) as UserProfile;
}

export async function deleteAccount(): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/v1/auth/me`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, `Gagal menghapus akun (${res.status})`));
  }
}

export async function chatTadabbur(
  messages: ChatMessage[],
  topK = 3
): Promise<TadabburChatResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/tadabbur/chat`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, top_k: topK }),
  });
  if (!res.ok) {
    throw new Error(`Gagal menghubungi layanan chat Tadabbur (${res.status})`);
  }
  return (await res.json()) as TadabburChatResponse;
}

export async function fetchTadabburHistory(): Promise<TadabburHistoryResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/tadabbur/history`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Gagal memuat riwayat chat Tadabbur (${res.status})`);
  }
  return (await res.json()) as TadabburHistoryResponse;
}

export async function clearTadabburHistory(): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/v1/tadabbur/history`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(
      await extractErrorMessage(res, `Gagal menghapus riwayat chat (${res.status})`)
    );
  }
}

export async function analyzeJournal(
  text: string,
  moodHint?: string,
  recentHistory: JournalHistorySignal[] = []
): Promise<JournalAnalyzeResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/journal/analyze`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      mood_hint: moodHint || null,
      recent_history: recentHistory,
    }),
  });
  if (!res.ok) {
    throw new Error(`Gagal menganalisis jurnal (${res.status})`);
  }
  return (await res.json()) as JournalAnalyzeResponse;
}

export async function fetchMyJournalHistory(): Promise<JournalHistoryResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/journal/entries`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Gagal memuat riwayat jurnal akun (${res.status})`);
  }
  return (await res.json()) as JournalHistoryResponse;
}

export async function deleteMyJournalEntry(entryId: string): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/v1/journal/entries/${encodeURIComponent(entryId)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, `Gagal menghapus catatan (${res.status})`));
  }
}

export async function clearMyJournalEntries(): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/v1/journal/entries`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, `Gagal menghapus riwayat (${res.status})`));
  }
}

export async function searchTadabbur(
  query: string,
  topK = 3
): Promise<TadabburSearchResponse> {
  const res = await fetch(`${getApiBase()}/api/v1/tadabbur/search`, {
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
    const res = await fetch(`${getApiBase()}/api/v1/education`, {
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
    const res = await fetch(`${getApiBase()}/api/v1/help-directory`, {
      cache: "no-store",
    });
    if (!res.ok) return FALLBACK_HELP_DIRECTORY;
    return (await res.json()) as HelpResource[];
  } catch {
    return FALLBACK_HELP_DIRECTORY;
  }
}
