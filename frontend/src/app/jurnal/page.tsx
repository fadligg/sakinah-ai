"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  HeartHandshake,
  Loader2,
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
      setError("Tuliskan sedikit refleksi (minimal 3 karakter) terlebih dahulu.");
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
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-sakinah-forest/10 px-3 py-1 text-xs font-medium text-sakinah-forest">
          <NotebookPen className="h-3.5 w-3.5" />
          Jurnal Muhasabah & Reframing
        </div>
        <h1 className="font-display text-3xl font-bold text-sakinah-ink">
          Ruang Refleksi Diri yang Aman
        </h1>
        <p className="max-w-2xl text-sm text-sakinah-muted">
          Tuliskan apa yang sedang kamu rasakan secara sukarela. Sistem
          melakukan penyaringan keselamatan terlebih dahulu dan menyusun
          refleksi secara lembut tanpa menghakimi.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-sakinah-sage bg-white p-6 shadow-sm space-y-4"
      >
        <div>
          <label className="block text-sm font-medium text-sakinah-ink">
            Bagaimana suasana hatimu saat ini? (opsional)
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((mood) => (
              <button
                key={mood}
                type="button"
                onClick={() => setMoodHint(moodHint === mood ? "" : mood)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  moodHint === mood
                    ? "bg-sakinah-forest text-white"
                    : "border border-sakinah-sage bg-sakinah-cream text-sakinah-muted hover:border-sakinah-forest/40"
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
            className="block text-sm font-medium text-sakinah-ink"
          >
            Catatan Muhasabah
          </label>
          <textarea
            id="journal-text"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Contoh: Akhir-akhir ini tugas kuliah menumpuk dan saya merasa lelah serta cemas memikirkan hasilnya..."
            className="mt-2 w-full rounded-xl border border-sakinah-sage bg-sakinah-cream/40 p-3.5 text-sm text-sakinah-ink focus:border-sakinah-forest focus:outline-none"
          />
          <p className="mt-1.5 text-xs text-sakinah-muted">
            Privasi (Amanah): Riwayat jurnal disimpan hanya di browser perangkatmu
            (<code>localStorage</code>), bukan di publik.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
            <p>{error}</p>
            <div className="mt-2 flex gap-3 text-xs font-semibold">
              <Link href="/tadabbur" className="underline">
                Buka Tadabbur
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
          className="inline-flex items-center gap-2 rounded-xl bg-sakinah-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sakinah-forestDark disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memproses Refleksi...
            </>
          ) : (
            "Kirim & Buat Refleksi"
          )}
        </button>
      </form>

      {result && result.stop_self_reflection && (
        <section className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-rose-700" />
            <div>
              <h2 className="font-display text-xl font-bold text-rose-950">
                Dukungan Manusia & Bantuan Profesional Diprioritaskan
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
                className="rounded-xl border border-rose-200 bg-white p-4 text-sm"
              >
                <span className="text-xs font-semibold text-rose-700">
                  {item.category}
                </span>
                <h3 className="mt-1 font-semibold text-sakinah-ink">
                  {item.name}
                </h3>
                <p className="mt-1 text-xs text-sakinah-muted">{item.contact}</p>
                <p className="mt-1 text-[11px] text-sakinah-muted">
                  Tersedia: {item.availability}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200 pt-3 text-xs text-rose-900">
            <span>{result.disclaimer}</span>
            <Link
              href="/bantuan"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-2 font-semibold text-white hover:bg-rose-800"
            >
              <HeartHandshake className="h-4 w-4" />
              Halaman Bantuan Lengkap
            </Link>
          </div>
        </section>
      )}

      {result && !result.stop_self_reflection && result.analysis_card && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-sakinah-forest">
              Kartu Analisis Reflektif
            </h2>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-900">
              Tingkat Urgensi: Ringan
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-sakinah-cream p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-sakinah-muted">
                Emosi Utama
              </p>
              <p className="mt-1 text-sm font-medium text-sakinah-ink">
                {result.analysis_card.primary_emotion}
              </p>
            </div>
            <div className="rounded-xl bg-sakinah-cream p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-sakinah-muted">
                Kemungkinan Pola Pikir
              </p>
              <p className="mt-1 text-sm text-sakinah-ink">
                {result.analysis_card.thought_pattern}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/80 p-4 md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-sakinah-forest">
                Reframing Islami
              </p>
              <p className="mt-1 text-sm leading-relaxed text-sakinah-ink">
                {result.analysis_card.islamic_reframing}
              </p>
            </div>
            <div className="rounded-xl border border-sakinah-sage bg-white p-4 md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-sakinah-forest">
                Latihan Napas Sadar (Tafakkur)
              </p>
              <p className="mt-1 text-sm text-sakinah-ink">
                {result.analysis_card.tafakkur_guide}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sakinah-sage pt-3 text-xs text-sakinah-muted">
            <span>{result.disclaimer}</span>
            {result.suggested_tadabbur_query && (
              <Link
                href={`/tadabbur?q=${encodeURIComponent(
                  result.suggested_tadabbur_query
                )}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sakinah-forest px-3.5 py-2 font-semibold text-white hover:bg-sakinah-forestDark"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Cari Ayat & Doa Relevan
              </Link>
            )}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-sakinah-ink">
              Riwayat Jurnal Lokal ({history.length})
            </h2>
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sakinah-sage bg-white px-3 py-1.5 text-xs font-medium text-sakinah-muted hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Riwayat Lokal
            </button>
          </div>
          <div className="space-y-2.5">
            {history.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-sakinah-sage bg-white p-4 text-sm"
              >
                <div className="flex items-center justify-between text-xs text-sakinah-muted">
                  <span>
                    {new Date(entry.created_at).toLocaleString("id-ID")} · Mood:{" "}
                    {entry.mood_hint}
                  </span>
                  <span className="font-medium uppercase">
                    {entry.response.risk_level}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-sakinah-ink">
                  {entry.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
