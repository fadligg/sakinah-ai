"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BookMarked,
  Bot,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { chatTadabbur } from "@/lib/api";
import {
  ChatMessage,
  HelpResource,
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
  llm_api: "Generative LLM + RAG Al-Qur'an & Hadis",
  free_llm_api: "Free Generative LLM + RAG Al-Qur'an & Hadis",
  rag_composer_lokal: "RAG Composer Lokal (Terverifikasi)",
  safety_guardrail: "Safety Guardrail Aktif",
};

function SourceCard({ item }: { item: TadabburItem }) {
  return (
    <div className="rounded-xl border border-sakinah-sage bg-sakinah-cream/70 p-3.5 text-xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-sakinah-forest">{item.title}</span>
        <span className="rounded bg-sakinah-sand px-2 py-0.5 text-[10px] font-semibold uppercase text-sakinah-forest">
          {item.type}
        </span>
      </div>
      <p
        dir="rtl"
        className="font-arab rounded-lg bg-white p-2.5 text-right text-lg leading-loose text-sakinah-forest"
      >
        {item.arabic_text}
      </p>
      <p className="italic text-sakinah-ink">&ldquo;{item.translation_id}&rdquo;</p>
      <p className="text-sakinah-muted">
        <strong>Rujukan:</strong> {item.source_metadata.reference} ·{" "}
        {item.source_metadata.authenticity}
      </p>
      {item.source_metadata.api_source && (
        <p className="truncate text-[11px] text-sakinah-muted">
          API:{" "}
          <a
            href={item.source_metadata.api_source}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-sakinah-forest"
          >
            {item.source_metadata.api_source}
          </a>
        </p>
      )}
    </div>
  );
}

function TadabburChatContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");

  const [messages, setMessages] = useState<UiChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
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

    const apiHistory: ChatMessage[] = nextEntries.map((m) => ({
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
      setExpandedSources((prev) => ({ ...prev, [assistantId]: true }));
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Maaf, server Sakinah-AI sedang tidak dapat dihubungi. Pastikan backend FastAPI berjalan di port 8000, atau buka langsung halaman Direktori Bantuan jika kamu butuh dukungan manusia.",
          generationMode: "safety_guardrail",
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuery && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      sendMessage(`Saya sedang merasa ${initialQuery}. Bisa bantu saran dan ayat/hadis penguatnya?`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  function handleReset() {
    setMessages([]);
    setInput("");
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-sakinah-forest/10 px-3 py-1 text-xs font-medium text-sakinah-forest">
            <Sparkles className="h-3.5 w-3.5" />
            Tadabbur AI · ChatGPT-Style RAG Al-Qur&apos;an & Hadis
          </div>
          <h1 className="font-display text-2xl font-bold text-sakinah-ink sm:text-3xl">
            Tanya &amp; Curhat Berbasis Al-Qur&apos;an dan Hadis
          </h1>
          <p className="text-sm text-sakinah-muted">
            Ceritakan apa yang sedang kamu keluhkan. Sakinah-AI akan memberi saran
            reflektif secara generatif dengan rujukan nyata dari korpus RAG terkurasi
            (EQuran.id &amp; hadith-api).
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sakinah-sage bg-white px-3.5 py-2 text-xs font-medium text-sakinah-ink hover:border-sakinah-forest/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Percakapan Baru
          </button>
        )}
      </div>

      {/* Chat Viewport */}
      <div className="min-h-[420px] rounded-2xl border border-sakinah-sage bg-white p-4 shadow-sm sm:p-6 flex flex-col justify-between gap-6">
        {messages.length === 0 ? (
          <div className="my-auto space-y-6 py-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sakinah-forest text-sakinah-gold">
              <Bot className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-semibold text-sakinah-ink">
                Assalamu&apos;alaikum, ada yang sedang membebani pikiranmu?
              </h2>
              <p className="mx-auto max-w-lg text-sm text-sakinah-muted">
                Tulis keluhanmu seperti berbicara dengan pendamping refleksi, atau pilih
                salah satu topik di bawah ini untuk memulai.
              </p>
            </div>
            <div className="mx-auto grid max-w-2xl gap-2.5 text-left sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="rounded-xl border border-sakinah-sage bg-sakinah-cream/60 p-3.5 text-xs leading-relaxed text-sakinah-ink transition hover:border-sakinah-forest hover:bg-sakinah-cream"
                >
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const sourcesOpen = expandedSources[msg.id] ?? true;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sakinah-forest text-sakinah-gold">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed sm:max-w-[82%] ${
                      isUser
                        ? "bg-sakinah-forest text-white"
                        : msg.stopSelfReflection
                        ? "border-2 border-rose-300 bg-rose-50 text-rose-950"
                        : "border border-sakinah-sage bg-sakinah-cream/40 text-sakinah-ink"
                    }`}
                  >
                    {!isUser && msg.generationMode && (
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-sakinah-muted">
                        {msg.stopSelfReflection ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-rose-700" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-sakinah-forest" />
                        )}
                        <span>{MODE_LABELS[msg.generationMode]}</span>
                      </div>
                    )}

                    <div className="whitespace-pre-line">{msg.content}</div>

                    {msg.stopSelfReflection &&
                      msg.helpResources &&
                      msg.helpResources.length > 0 && (
                        <div className="mt-4 space-y-2.5 border-t border-rose-200 pt-3">
                          <div className="grid gap-2 sm:grid-cols-2">
                            {msg.helpResources.map((res) => (
                              <div
                                key={res.id}
                                className="rounded-xl border border-rose-200 bg-white p-3 text-xs"
                              >
                                <p className="font-semibold text-rose-800">
                                  {res.category}
                                </p>
                                <p className="mt-0.5 font-medium text-sakinah-ink">
                                  {res.name}
                                </p>
                                <p className="mt-1 text-sakinah-muted">{res.contact}</p>
                              </div>
                            ))}
                          </div>
                          <Link
                            href="/bantuan"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                          >
                            <HeartHandshake className="h-3.5 w-3.5" />
                            Lihat Direktori Bantuan Lengkap
                          </Link>
                        </div>
                      )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4 border-t border-sakinah-sage pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSources((prev) => ({
                              ...prev,
                              [msg.id]: !sourcesOpen,
                            }))
                          }
                          className="flex w-full items-center justify-between text-xs font-semibold text-sakinah-forest"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <BookMarked className="h-3.5 w-3.5" />
                            Dasar Rujukan RAG ({msg.sources.length} Sumber Terverifikasi)
                          </span>
                          {sourcesOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>

                        {sourcesOpen && (
                          <div className="mt-2.5 space-y-2.5">
                            {msg.sources.map((src) => (
                              <SourceCard key={src.id} item={src} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {!isUser && msg.disclaimer && (
                      <p className="mt-3 text-[11px] text-sakinah-muted">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>

                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sakinah-sand text-sakinah-forest">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sakinah-forest text-sakinah-gold">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-2xl border border-sakinah-sage bg-sakinah-cream/40 px-4 py-3 text-xs text-sakinah-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-sakinah-forest" />
                  Mencari rujukan Al-Qur&apos;an &amp; Hadis serta menyusun refleksi...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="border-t border-sakinah-sage pt-4"
        >
          <div className="flex items-end gap-2.5">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tulis keluhan atau pertanyaanmu di sini... (Enter untuk kirim, Shift+Enter baris baru)"
              className="flex-1 resize-none rounded-xl border border-sakinah-sage bg-sakinah-cream/40 px-3.5 py-2.5 text-sm text-sakinah-ink focus:border-sakinah-forest focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Kirim pesan"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-sakinah-forest px-4 text-sm font-semibold text-white transition hover:bg-sakinah-forestDark disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TadabburPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-sakinah-muted">
          Memuat ruang Tadabbur AI...
        </div>
      }
    >
      <TadabburChatContent />
    </Suspense>
  );
}
