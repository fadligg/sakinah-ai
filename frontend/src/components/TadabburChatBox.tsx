"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Loader2,
  MoonStar,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import {
  chatTadabbur,
  clearTadabburHistory,
  fetchTadabburHistory,
} from "@/lib/api";
import {
  clearTadabburSessionCache,
  loadTadabburSessionCache,
  saveTadabburSessionCache,
} from "@/lib/storage";
import { useAuth } from "./AuthProvider";
import {
  ChatMessage,
  HelpResource,
  SavedTadabburMessage,
  TadabburChatResponse,
  TadabburItem,
} from "@/lib/types";

interface UiChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  generationMode?: TadabburChatResponse["generation_mode"];
  sources?: TadabburItem[];
  helpResources?: HelpResource[];
  stopSelfReflection?: boolean;
  disclaimer?: string;
}

const STARTER_PROMPTS = [
  "Skripsi dan tugas numpuk bikin saya kewalahan dan cemas.",
  "Saya sering overthinking soal masa depan dan takut gagal.",
  "Hati lagi sedih, kecewa, dan merasa sendirian.",
  "Saya lagi kesal dan susah menahan marah sama orang terdekat.",
];

const MODE_LABELS: Record<
  NonNullable<UiChatEntry["generationMode"]>,
  string
> = {
  llm_api: "AI Refleksi + RAG Al-Qur'an & Hadis",
  free_llm_api: "AI Refleksi + RAG Al-Qur'an & Hadis",
  rag_composer_lokal: "Refleksi RAG Terkurasi",
  safety_guardrail: "Safety Guardrail Aktif",
};

function sanitizeChatDisplay(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "");
}

function SourceCard({ item }: { item: TadabburItem }) {
  return (
    <div className="glass-subtle rounded-2xl border border-white/65 p-4 text-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#1E2D2A]">{item.title}</span>
        <span className="rounded-full border border-[#C5A059]/40 bg-[#C5A059]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1E2D2A]">
          {item.type}
        </span>
      </div>
      <p
        dir="rtl"
        className="font-arab rounded-xl border border-white/70 bg-white/65 p-3 text-right text-lg leading-loose text-[#1E2D2A]"
      >
        {item.arabic_text}
      </p>
      <p className="font-display italic text-[13px] leading-relaxed text-[#1E2D2A]/90">
        &ldquo;{item.translation_id}&rdquo;
      </p>
      <p className="text-[#4A5D58]">
        <strong className="font-semibold text-[#1E2D2A]">Rujukan:</strong>{" "}
        {item.source_metadata.reference} · {item.source_metadata.authenticity}
      </p>
      {item.source_metadata.api_source && (
        <p className="truncate text-[11px] text-[#4A5D58]">
          Sumber:{" "}
          <a
            href={item.source_metadata.api_source}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-[#C5A059]/60 hover:text-[#2C6E58]"
          >
            {item.source_metadata.api_source}
          </a>
        </p>
      )}
    </div>
  );
}

interface TadabburChatBoxProps {
  initialQuery?: string | null;
}

function mapSavedMessage(item: SavedTadabburMessage): UiChatEntry {
  return {
    id: item.id,
    role: item.role,
    content: item.content,
    generationMode: item.generation_mode ?? undefined,
    sources: item.sources,
    helpResources: item.help_resources,
    stopSelfReflection: item.stop_self_reflection,
    disclaimer: item.disclaimer ?? undefined,
  };
}

export function TadabburChatBox({ initialQuery = null }: TadabburChatBoxProps) {
  const { user, loading: authLoading } = useAuth();
  const [messages, setMessages] = useState<UiChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [expandedSources, setExpandedSources] = useState<
    Record<string, boolean>
  >({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const autoTriggeredRef = useRef(false);

  const scopeKey = user ? user.id : "guest";

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setHistoryReady(false);

    const cached = loadTadabburSessionCache<UiChatEntry>(scopeKey);
    if (cached.length > 0) {
      setMessages(cached);
    } else {
      setMessages([]);
    }

    if (user) {
      if (cached.length === 0) {
        setHistoryLoading(true);
      }
      fetchTadabburHistory()
        .then((resp) => {
          if (!active) return;
          const mapped = resp.messages.map(mapSavedMessage);
          setMessages(mapped);
          saveTadabburSessionCache(scopeKey, mapped);
        })
        .catch(() => {
          // Pertahankan cache sesi jika sinkronisasi gagal sementara
        })
        .finally(() => {
          if (active) {
            setHistoryLoading(false);
            setHistoryReady(true);
          }
        });
    } else {
      setHistoryLoading(false);
      setHistoryReady(true);
    }

    return () => {
      active = false;
    };
  }, [user, authLoading, scopeKey]);

  useEffect(() => {
    if (!historyReady) return;
    saveTadabburSessionCache(scopeKey, messages);
  }, [messages, historyReady, scopeKey]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      const container = scrollContainerRef.current;
      if (container) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth",
        });
      }
    }
  }, [messages, loading]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userEntry: UiChatEntry = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextEntries = [...messages, userEntry];
    setMessages(nextEntries);
    setInput("");
    setLoading(true);

    const apiHistory: ChatMessage[] = nextEntries.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const resp = await chatTadabbur(apiHistory, 3);
      const assistantId = `assistant-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          content: resp.reply,
          generationMode: resp.generation_mode,
          sources: resp.sources,
          helpResources: resp.help_resources,
          stopSelfReflection: resp.stop_self_reflection,
          disclaimer: resp.disclaimer,
        },
      ]);
      setExpandedSources((prev) => ({ ...prev, [assistantId]: false }));
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Maaf, server Sakinah-AI sedang tidak dapat dihubungi saat ini. Pastikan backend FastAPI berjalan di port 8000, atau buka halaman Direktori Bantuan jika kamu membutuhkan dukungan manusia.",
          generationMode: "safety_guardrail",
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (historyReady && initialQuery && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      sendMessage(
        `Saya sedang merasa ${initialQuery}. Bisa bantu saran dan ayat/hadis penguatnya?`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyReady, initialQuery]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  async function handleReset() {
    setMessages([]);
    setInput("");
    clearTadabburSessionCache(scopeKey);
    if (user) {
      try {
        await clearTadabburHistory();
      } catch {
        // Abaikan error jaringan saat reset lokal
      }
    }
  }

  return (
    <div className="glass-panel mx-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl">
      {/* Chat Window Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/25 px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-gradient-to-br from-white/80 to-[#E8D5B5]/45 text-[#2C6E58] shadow-sm">
            <MoonStar className="h-5 w-5 text-[#2C6E58]" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#1E2D2A] sm:text-lg">
              Pendamping Refleksi AI (Qaulan Maisura)
            </h2>
            <p className="text-xs text-[#4A5D58]">
              Terhubung dengan rujukan Al-Qur&apos;an &amp; Hadis terkurasi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              title={user ? "Hapus riwayat percakapan akun & mulai baru" : "Mulai percakapan baru"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/70 bg-white/55 px-3 py-1.5 text-xs font-medium text-[#1E2D2A] transition hover:bg-white/80 hover:text-rose-700"
            >
              {user ? (
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>{user ? "Hapus Chat" : "Baru"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages Area */}
      <div
        ref={scrollContainerRef}
        className="flex min-h-[380px] max-h-[540px] flex-col justify-between overflow-y-auto px-4 py-6 sm:px-7"
      >
        {messages.length === 0 && (authLoading || historyLoading) ? (
          <div className="my-auto space-y-4 py-6 animate-pulse">
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#2C6E58]">
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
              <span>Memuat percakapan Tadabbur terakhirmu...</span>
            </div>
            <div className="mx-auto h-16 max-w-md rounded-2xl bg-white/55" />
            <div className="mx-auto h-20 max-w-lg rounded-2xl bg-white/45" />
          </div>
        ) : messages.length === 0 ? (
          <div className="my-auto space-y-6 py-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-[#C5A059]/45 bg-gradient-to-br from-white/85 via-[#E6F0EC]/70 to-[#E8D5B5]/50 shadow-glass">
              <MoonStar
                className="h-7 w-7 text-[#C5A059]"
                strokeWidth={1.5}
              />
            </div>

            <div className="space-y-2">
              <p className="font-arab text-xl text-[#2C6E58]">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <h3 className="font-display text-xl font-semibold text-[#1E2D2A] sm:text-2xl">
                {user
                  ? `Assalamu'alaikum ${user.display_name}, ceritakan apa yang sedang hatimu rasakan`
                  : "Assalamu'alaikum, ceritakan apa yang sedang hatimu rasakan"}
              </h3>
              <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#4A5D58]">
                Tuliskan kegelisahan, lelah, atau pertanyaanmu tanpa ragu. Kamu
                juga bisa memulai dari salah satu topik refleksi di bawah ini.
              </p>
            </div>

            <div className="mx-auto grid max-w-2xl gap-2.5 text-left sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="glass-card-interactive rounded-2xl px-4 py-3 text-xs leading-relaxed text-[#1E2D2A]"
                >
                  <span className="mr-1.5 text-[#C5A059]">✦</span>
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const sourcesOpen = expandedSources[msg.id] ?? false;

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-3 ${isUser ? "justify-end" : "justify-start"
                    }`}
                >
                  {!isUser && (
                    <div
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/75 text-[#C5A059] shadow-sm backdrop-blur-md"
                    >
                      <MoonStar className="h-4 w-4" strokeWidth={1.6} />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed sm:max-w-[80%] sm:px-5 sm:py-4 ${isUser
                        ? "glass-bubble-user rounded-br-sm"
                        : msg.stopSelfReflection
                          ? "rounded-bl-sm border border-rose-300/80 bg-rose-50/75 text-rose-950 backdrop-blur-lg shadow-glass"
                          : "glass-bubble-ai rounded-bl-sm"
                      }`}
                  >
                    {!isUser && msg.generationMode && (
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#4A5D58]">
                        {msg.stopSelfReflection ? (
                          <AlertTriangle
                            className="h-3.5 w-3.5 text-rose-700"
                            strokeWidth={1.6}
                          />
                        ) : (
                          <Sparkles
                            className="h-3.5 w-3.5 text-[#C5A059]"
                            strokeWidth={1.6}
                          />
                        )}
                        <span>{MODE_LABELS[msg.generationMode]}</span>
                      </div>
                    )}

                    <div className="whitespace-pre-line">
                      {isUser ? msg.content : sanitizeChatDisplay(msg.content)}
                    </div>

                    {msg.stopSelfReflection &&
                      msg.helpResources &&
                      msg.helpResources.length > 0 && (
                        <div className="mt-4 space-y-2.5 border-t border-rose-200/80 pt-3">
                          <div className="grid gap-2 sm:grid-cols-2">
                            {msg.helpResources.map((res) => (
                              <div
                                key={res.id}
                                className="rounded-xl border border-rose-200/80 bg-white/75 p-3 text-xs"
                              >
                                <p className="font-semibold text-rose-800">
                                  {res.category}
                                </p>
                                <p className="mt-0.5 font-medium text-[#1E2D2A]">
                                  {res.name}
                                </p>
                                <p className="mt-1 text-[#4A5D58]">
                                  {res.contact}
                                </p>
                              </div>
                            ))}
                          </div>
                          <Link
                            href="/bantuan"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-800"
                          >
                            <HeartHandshake
                              className="h-3.5 w-3.5"
                              strokeWidth={1.6}
                            />
                            Lihat Direktori Bantuan Lengkap
                          </Link>
                        </div>
                      )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4 border-t border-white/70 pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSources((prev) => ({
                              ...prev,
                              [msg.id]: !sourcesOpen,
                            }))
                          }
                          className="flex w-full items-center justify-between text-xs font-semibold text-[#2C6E58]"
                        >
                          <span className="inline-flex items-center gap-1.5 text-left">
                            <BookMarked
                              className="h-3.5 w-3.5 shrink-0 text-[#C5A059]"
                              strokeWidth={1.6}
                            />
                            <span>
                              Lihat Detail Rujukan RAG ({msg.sources.length} Sumber · Utama:{" "}
                              {msg.sources[0]?.title})
                            </span>
                          </span>
                          {sourcesOpen ? (
                            <ChevronUp className="h-4 w-4" strokeWidth={1.6} />
                          ) : (
                            <ChevronDown className="h-4 w-4" strokeWidth={1.6} />
                          )}
                        </button>

                        {sourcesOpen && (
                          <div className="mt-3 space-y-2.5">
                            {msg.sources.map((src) => (
                              <SourceCard key={src.id} item={src} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {!isUser && msg.disclaimer && (
                      <p className="mt-3 text-[11px] text-[#4A5D58]">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>

                  {isUser && (
                    <div
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-[#2C6E58]/80 text-[#F9F6F0] shadow-sm backdrop-blur-md"
                    >
                      <User className="h-4 w-4" strokeWidth={1.6} />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/75 text-[#C5A059] shadow-sm">
                  <MoonStar className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div className="glass-bubble-ai inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-[#4A5D58]">
                  <Loader2
                    className="h-4 w-4 animate-spin text-[#2C6E58]"
                    strokeWidth={1.8}
                  />
                  <span>
                    Menelusuri rujukan Al-Qur&apos;an &amp; Hadis serta menyusun
                    refleksi lembut...
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-white/60 bg-white/30 px-4 py-4 sm:px-7"
      >
        <div className="flex items-end gap-3">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ceritakan apa yang kamu rasakan hari ini... (Enter untuk kirim, Shift+Enter baris baru)"
            className="glass-input flex-1 resize-none rounded-2xl px-4 py-3 text-sm placeholder:text-[#4A5D58]/75"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Kirim pesan refleksi"
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-[#2C6E58] px-5 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" strokeWidth={1.7} />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </div>
        <p className="mt-2 text-[11px] text-[#4A5D58]">
          {user
            ? "Privasi (Amanah): Riwayat percakapan tersimpan privat untuk akunmu agar bisa dilanjutkan kapan saja, dan dapat dihapus lewat tombol Hapus Chat."
            : "Mode Tamu: Percakapan bertahan selama kamu berpindah halaman di tab ini, dan otomatis bersih saat tab ditutup."}
        </p>
      </form>
    </div>
  );
}

