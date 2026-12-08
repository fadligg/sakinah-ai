"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  HeartHandshake,
  Loader2,
  MoonStar,
  NotebookPen,
  Sparkles,
  Trash2,
} from "lucide-react";
import { analyzeJournal } from "@/lib/api";
import {
  clearJournalHistory,
  loadJournalHistory,
  saveJournalEntry,
} from "@/lib/storage";
import { JournalAnalyzeResponse, JournalHistoryEntry } from "@/lib/types";

const MOOD_OPTIONS = ["Tenang", "Lelah", "Cemas", "Sedih", "Marah", "Kewalahan"];

export default function JurnalPage() {
  const [text, setText] = useState("");
  const [moodHint, setMoodHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JournalAnalyzeResponse | null>(null);
  const [history, setHistory] = useState<JournalHistoryEntry[]>([]);

  useEffect(() => {
    setHistory(loadJournalHistory());
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (text.trim().length < 3) {
      setError(
        "Tuliskan sedikit refleksi (minimal 3 karakter) terlebih dahulu."
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await analyzeJournal(text.trim(), moodHint || undefined);
      setResult(response);
      const updated = saveJournalEntry({
        id: `${Date.now()}`,
        created_at: new Date().toISOString(),
        mood_hint: moodHint || "-",
        text: text.trim(),
        response,
      });
      setHistory(updated);
    } catch {
      setError(
        "Layanan analisis AI sedang tidak dapat dihubungi. Kamu tetap dapat mengakses konten Tadabbur atau Direktori Bantuan profesional."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleClearHistory() {
    clearJournalHistory();
    setHistory([]);
  }

  return (
    <div className="space-y-8 pb-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-white/60 px-3.5 py-1 text-xs font-medium text-[#1E2D2A]">
          <NotebookPen
            className="h-3.5 w-3.5 text-[#C5A059]"
            strokeWidth={1.6}
          />
          <span>Jurnal Refleksi AI &amp; Muhasabah</span>
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#1E2D2A] sm:text-4xl">
          Ruang Refleksi Diri yang Aman &amp; Lembut
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4A5D58]">
          Tuliskan apa yang sedang kamu rasakan secara sukarela. Sistem
          melakukan penyaringan keselamatan terlebih dahulu dan menyusun
          refleksi Islami dengan pendekatan <em>Qaulan Maisura</em>.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium text-[#1E2D2A]">
            Bagaimana suasana hatimu saat ini? (opsional)
          </label>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((mood) => (
              <button
                key={mood}
                type="button"
                onClick={() => setMoodHint(moodHint === mood ? "" : mood)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  moodHint === mood
                    ? "bg-[#2C6E58] text-[#F9F6F0] shadow-emerald-glow"
                    : "border border-white/65 bg-white/45 text-[#4A5D58] hover:bg-white/75 hover:text-[#1E2D2A]"
                }`}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="journal-text"
            className="block text-sm font-medium text-[#1E2D2A]"
          >
            Catatan Muhasabah
          </label>
          <textarea
            id="journal-text"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Contoh: Akhir-akhir ini tugas kuliah menumpuk dan saya merasa lelah serta cemas memikirkan hasilnya..."
            className="glass-input mt-2 w-full rounded-2xl p-4 text-sm placeholder:text-[#4A5D58]/70"
          />
          <p className="mt-2 text-xs text-[#4A5D58]">
            Privasi (Amanah): Riwayat jurnal disimpan hanya di browser
            perangkatmu (<code>localStorage</code>), bukan di publik.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/75 p-4 text-sm text-rose-900 backdrop-blur-md">
            <p>{error}</p>
            <div className="mt-2 flex gap-3 text-xs font-semibold">
              <Link href="/tadabbur" className="underline">
                Buka Tadabbur AI
              </Link>
              <Link href="/bantuan" className="underline">
                Buka Direktori Bantuan
              </Link>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#2C6E58] px-6 py-3 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443] disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.7} />
              <span>Memproses Refleksi...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-[#E8D5B5]" strokeWidth={1.6} />
              <span>Kirim &amp; Buat Refleksi</span>
            </>
          )}
        </button>
      </form>

      {result && result.stop_self_reflection && (
        <section className="rounded-3xl border border-rose-300/80 bg-rose-50/75 p-6 backdrop-blur-lg shadow-glass sm:p-7 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-6 w-6 shrink-0 text-rose-700"
              strokeWidth={1.6}
            />
            <div>
              <h2 className="font-display text-xl font-semibold text-rose-950">
                Dukungan Manusia &amp; Bantuan Profesional Diprioritaskan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-rose-900">
                {result.empathic_message}
              </p>
              <p className="mt-2 text-xs text-rose-800">
                Alasan penyaringan awal: {result.triage_reason}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.help_resources.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-rose-200/80 bg-white/80 p-4 text-sm"
              >
                <span className="text-xs font-semibold text-rose-700">
                  {item.category}
                </span>
                <h3 className="mt-1 font-semibold text-[#1E2D2A]">
                  {item.name}
                </h3>
                <p className="mt-1 text-xs text-[#4A5D58]">{item.contact}</p>
                <p className="mt-1 text-[11px] text-[#4A5D58]">
                  Tersedia: {item.availability}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200 pt-3 text-xs text-rose-900">
            <span>{result.disclaimer}</span>
            <Link
              href="/bantuan"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 font-semibold text-white hover:bg-rose-800"
            >
              <HeartHandshake className="h-4 w-4" strokeWidth={1.6} />
              <span>Halaman Bantuan Lengkap</span>
            </Link>
          </div>
        </section>
      )}

      {result && !result.stop_self_reflection && result.analysis_card && (
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MoonStar
                className="h-5 w-5 text-[#C5A059]"
                strokeWidth={1.6}
              />
              <h2 className="font-display text-xl font-semibold text-[#1E2D2A]">
                Kartu Analisis Reflektif
              </h2>
            </div>
            <span className="rounded-full border border-[#2C6E58]/30 bg-[#2C6E58]/10 px-3.5 py-1 text-xs font-medium text-[#2C6E58]">
              Tingkat Urgensi: Ringan
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="glass-subtle rounded-2xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4A5D58]">
                Emosi Utama
              </p>
              <p className="mt-1.5 text-sm font-medium text-[#1E2D2A]">
                {result.analysis_card.primary_emotion}
              </p>
            </div>
            <div className="glass-subtle rounded-2xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#4A5D58]">
                Kemungkinan Pola Pikir
              </p>
              <p className="mt-1.5 text-sm text-[#1E2D2A]">
                {result.analysis_card.thought_pattern}
              </p>
            </div>
            <div className="rounded-2xl border border-[#C5A059]/35 bg-[#E8D5B5]/25 p-5 md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2C6E58]">
                Reframing Islami
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1E2D2A]">
                {result.analysis_card.islamic_reframing}
              </p>
            </div>
            <div className="glass-subtle rounded-2xl p-5 md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2C6E58]">
                Latihan Napas Sadar (Tafakkur)
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#1E2D2A]">
                {result.analysis_card.tafakkur_guide}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/60 pt-4 text-xs text-[#4A5D58]">
            <span>{result.disclaimer}</span>
            {result.suggested_tadabbur_query && (
              <Link
                href={`/tadabbur?q=${encodeURIComponent(
                  result.suggested_tadabbur_query
                )}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2C6E58] px-4 py-2.5 font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
              >
                <Sparkles
                  className="h-3.5 w-3.5 text-[#E8D5B5]"
                  strokeWidth={1.6}
                />
                <span>Cari Ayat &amp; Doa Relevan</span>
              </Link>
            )}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#1E2D2A]">
              Riwayat Jurnal Lokal ({history.length})
            </h2>
            <button
              type="button"
              onClick={handleClearHistory}
              className="glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#4A5D58] transition hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Hapus Riwayat Lokal</span>
            </button>
          </div>
          <div className="grid gap-3">
            {history.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="glass-panel rounded-2xl p-4 text-sm"
              >
                <div className="flex items-center justify-between text-xs text-[#4A5D58]">
                  <span>
                    {new Date(entry.created_at).toLocaleString("id-ID")} · Mood:{" "}
                    {entry.mood_hint}
                  </span>
                  <span className="rounded-full border border-[#C5A059]/35 bg-white/50 px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#1E2D2A]">
                    {entry.response.risk_level}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-[#1E2D2A]">{entry.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
