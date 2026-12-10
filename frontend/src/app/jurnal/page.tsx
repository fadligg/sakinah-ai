"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  HeartHandshake,
  Loader2,
  LockKeyhole,
  MoonStar,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import {
  analyzeJournal,
  clearMyJournalEntries,
  deleteMyJournalEntry,
  fetchMyJournalHistory,
} from "@/lib/api";
import {
  clearJournalHistory,
  loadJournalHistory,
  saveJournalEntry,
} from "@/lib/storage";
import {
  CumulativeJournalStatus,
  JournalAnalyzeResponse,
  JournalHistoryEntry,
  JournalHistorySignal,
  JournalRiskLevel,
  JournalTrend,
} from "@/lib/types";

const MOOD_OPTIONS = ["Tenang", "Lelah", "Cemas", "Sedih", "Marah", "Kewalahan"];

const RISK_TIERS: {
  key: JournalRiskLevel;
  label: string;
  activeSegmentClass: string;
}[] = [
  { key: "aman", label: "Aman", activeSegmentClass: "bg-emerald-600 text-white" },
  { key: "waspada", label: "Waspada", activeSegmentClass: "bg-amber-500 text-white" },
  { key: "risiko_tinggi", label: "Risiko Tinggi", activeSegmentClass: "bg-orange-600 text-white" },
  { key: "krisis", label: "Bahaya / Krisis", activeSegmentClass: "bg-rose-700 text-white" },
];

const RISK_META: Record<
  JournalRiskLevel,
  {
    label: string;
    subtitle: string;
    badgeClass: string;
  }
> = {
  aman: {
    label: "Aman",
    subtitle: "Refleksi harian stabil & aman untuk muhasabah mandiri",
    badgeClass: "border-emerald-300 bg-emerald-50/90 text-emerald-900",
  },
  waspada: {
    label: "Waspada",
    subtitle: "Terdeteksi stres/kelelahan sedang — jaga ritme & prinsip Tawazun",
    badgeClass: "border-amber-300 bg-amber-50/90 text-amber-900",
  },
  risiko_tinggi: {
    label: "Risiko Tinggi",
    subtitle: "Beban emosional berat — dukungan konselor/psikolog sangat dianjurkan",
    badgeClass: "border-orange-300 bg-orange-50/90 text-orange-950",
  },
  krisis: {
    label: "Bahaya / Krisis",
    subtitle: "Prioritas keselamatan — hentikan refleksi mandiri & hubungi bantuan segera",
    badgeClass: "border-rose-300 bg-rose-100 text-rose-950",
  },
};

const DEFAULT_SCORE_BY_LEVEL: Record<JournalRiskLevel, number> = {
  aman: 18,
  waspada: 45,
  risiko_tinggi: 72,
  krisis: 92,
};

const TREND_META: Record<
  JournalTrend,
  { label: string; className: string }
> = {
  membaik: {
    label: "Tren: Membaik",
    className: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  stabil: {
    label: "Tren: Stabil",
    className: "border-[#C5A059]/40 bg-white/70 text-[#4A5D58]",
  },
  meningkat: {
    label: "Tren: Tekanan Meningkat",
    className: "border-amber-300 bg-amber-50 text-amber-900",
  },
};

function normalizeRiskLevel(level: JournalAnalyzeResponse["risk_level"]): JournalRiskLevel {
  return level === "ringan" ? "aman" : level;
}

function buildRecentSignals(entries: JournalHistoryEntry[], limit = 6): JournalHistorySignal[] {
  return [...entries]
    .slice(0, limit)
    .reverse()
    .map((entry) => {
      const level = normalizeRiskLevel(entry.response.risk_level);
      const score =
        typeof entry.response.risk_score === "number"
          ? entry.response.risk_score
          : DEFAULT_SCORE_BY_LEVEL[level];
      return { risk_level: level, risk_score: score };
    });
}

function deriveLegacyCumulative(entries: JournalHistoryEntry[]): CumulativeJournalStatus | null {
  if (entries.length === 0) return null;
  const latestSaved = entries[0].response.cumulative_status;
  if (latestSaved) return latestSaved;

  const signals = buildRecentSignals(entries, 7);
  let ewma = signals[0].risk_score;
  for (let i = 1; i < signals.length; i += 1) {
    ewma = 0.45 * signals[i].risk_score + 0.55 * ewma;
  }
  const cumulative_score = Math.round(ewma);
  const cumulative_level: JournalRiskLevel =
    cumulative_score >= 85
      ? "krisis"
      : cumulative_score >= 60
      ? "risiko_tinggi"
      : cumulative_score >= 30
      ? "waspada"
      : "aman";

  return {
    cumulative_level,
    cumulative_score,
    entries_counted: signals.length,
    trend: "stabil",
    summary_note: `Ringkasan dari ${signals.length} catatan terakhir menempatkan kondisimu di batas ${RISK_META[cumulative_level].label}.`,
    recommendation:
      cumulative_level === "aman"
        ? "Pertahankan kebiasaan muhasabah dan jaga ritme istirahatmu."
        : "Luangkan waktu jeda yang sehat dan pertimbangkan berbicara dengan orang tepercaya atau konselor.",
  };
}

function RiskTierSegments({ activeLevel }: { activeLevel: JournalRiskLevel }) {
  const activeIdx = RISK_TIERS.findIndex((t) => t.key === activeLevel);
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {RISK_TIERS.map((tier, idx) => {
        const isCurrent = idx === activeIdx;
        const isPassed = idx < activeIdx;
        return (
          <div key={tier.key} className="space-y-1">
            <div
              className={`h-2 rounded-full transition-all ${
                isCurrent
                  ? tier.activeSegmentClass
                  : isPassed
                  ? "bg-[#1E2D2A]/25"
                  : "bg-[#1E2D2A]/10"
              }`}
            />
            <p
              className={`text-center text-[10px] font-medium ${
                isCurrent ? "font-semibold text-[#1E2D2A]" : "text-[#4A5D58]/75"
              }`}
            >
              {tier.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function CumulativeStatusCard({ status }: { status: CumulativeJournalStatus }) {
  const meta = RISK_META[status.cumulative_level];
  const trendInfo = TREND_META[status.trend];

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/75 text-[#2C6E58]">
            <Activity className="h-4 w-4" strokeWidth={1.7} />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1E2D2A]">
              Akumulasi Batas Kondisi ({status.entries_counted} Jurnal Terakhir)
            </h3>
            <p className="text-xs text-[#4A5D58]">{status.summary_note}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${trendInfo.className}`}
          >
            {trendInfo.label}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
          >
            {meta.label} ({status.cumulative_score}/100)
          </span>
        </div>
      </div>

      <RiskTierSegments activeLevel={status.cumulative_level} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/65 bg-white/45 px-4 py-3 text-xs text-[#4A5D58]">
        <p>
          <strong className="text-[#1E2D2A]">Saran Tindak Lanjut:</strong>{" "}
          {status.recommendation}
        </p>
        {(status.cumulative_level === "risiko_tinggi" ||
          status.cumulative_level === "krisis") && (
          <Link
            href="/bantuan"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-700 px-3.5 py-1.5 font-semibold text-white hover:bg-orange-800"
          >
            <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Hubungi Bantuan</span>
          </Link>
        )}
      </div>
    </div>
  );
}

function RiskSpectrumBar({
  level,
  score,
  reason,
}: {
  level: JournalAnalyzeResponse["risk_level"];
  score?: number;
  reason: string;
}) {
  const normalized = normalizeRiskLevel(level);
  const meta = RISK_META[normalized];

  return (
    <div className="glass-subtle rounded-2xl border border-white/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A5D58]">
            Indikator Kategori Jurnal
          </p>
          <p className="mt-0.5 text-xs text-[#4A5D58]">{meta.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {typeof score === "number" && (
            <span className="text-xs font-medium text-[#4A5D58]">
              Skor Risiko: <strong className="text-[#1E2D2A]">{score}/100</strong>
            </span>
          )}
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
        </div>
      </div>

      <RiskTierSegments activeLevel={normalized} />

      <p className="text-xs text-[#4A5D58]">
        <strong className="text-[#1E2D2A]">Alasan Triage:</strong> {reason}
      </p>
    </div>
  );
}

export default function JurnalPage() {
  const { user, loading: authLoading } = useAuth();
  const [text, setText] = useState("");
  const [moodHint, setMoodHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JournalAnalyzeResponse | null>(null);
  const [history, setHistory] = useState<JournalHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [accountCumulative, setAccountCumulative] =
    useState<CumulativeJournalStatus | null>(null);

  useEffect(() => {
    if (authLoading) {
      setHistoryLoading(true);
      return;
    }
    let active = true;
    setResult(null);

    if (user) {
      setHistoryLoading(true);
      fetchMyJournalHistory()
        .then((data) => {
          if (!active) return;
          setHistory(data.entries);
          setAccountCumulative(data.cumulative_status ?? null);
        })
        .catch(() => {
          if (!active) return;
          setHistory([]);
          setAccountCumulative(null);
        })
        .finally(() => {
          if (active) setHistoryLoading(false);
        });
    } else {
      setHistory(loadJournalHistory());
      setAccountCumulative(null);
      setHistoryLoading(false);
    }

    return () => {
      active = false;
    };
  }, [user, authLoading]);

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
    setResult(null);
    try {
      const recentSignals = user ? [] : buildRecentSignals(history, 6);
      const response = await analyzeJournal(
        text.trim(),
        moodHint || undefined,
        recentSignals
      );
      setResult(response);
      if (!response.is_off_topic) {
        if (user) {
          const synced = await fetchMyJournalHistory();
          setHistory(synced.entries);
          setAccountCumulative(
            synced.cumulative_status ?? response.cumulative_status ?? null
          );
        } else {
          const updated = saveJournalEntry({
            id: `${Date.now()}`,
            created_at: new Date().toISOString(),
            mood_hint: moodHint || "-",
            text: text.trim(),
            response,
          });
          setHistory(updated);
        }
      }
      setText("");
      setMoodHint("");
    } catch {
      setError(
        "Layanan analisis AI sedang tidak dapat dihubungi. Kamu tetap dapat mengakses konten Tadabbur atau Direktori Bantuan profesional."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteEntry(entryId: string) {
    if (!user) return;
    try {
      await deleteMyJournalEntry(entryId);
      const synced = await fetchMyJournalHistory();
      setHistory(synced.entries);
      setAccountCumulative(synced.cumulative_status ?? null);
    } catch {
      setError("Gagal menghapus catatan jurnal.");
    }
  }

  async function handleClearHistory() {
    if (user) {
      try {
        await clearMyJournalEntries();
        setHistory([]);
        setAccountCumulative(null);
        setResult(null);
      } catch {
        setError("Gagal menghapus riwayat jurnal akun.");
      }
      return;
    }
    clearJournalHistory();
    setHistory([]);
    setResult(null);
  }

  return (
    <div className="space-y-8 pb-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-white/60 px-3.5 py-1 text-xs font-medium text-[#1E2D2A]">
            <NotebookPen
              className="h-3.5 w-3.5 text-[#C5A059]"
              strokeWidth={1.6}
            />
            <span>Jurnal Refleksi AI &amp; Muhasabah</span>
          </div>
          {authLoading ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/55 px-3.5 py-1 text-xs font-medium text-[#4A5D58]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2C6E58]" strokeWidth={1.8} />
              <span>Memeriksa sesi akun...</span>
            </span>
          ) : (
            user && (
              <Link
                href="/akun"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2C6E58]/35 bg-[#2C6E58]/10 px-3.5 py-1 text-xs font-medium text-[#2C6E58] hover:bg-[#2C6E58]/15"
              >
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
                <span>Akun Privat: {user.display_name} · Atur</span>
              </Link>
            )
          )}
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#1E2D2A] sm:text-4xl">
          {user
            ? `Assalamu'alaikum, ${user.display_name}`
            : "Ruang Refleksi Diri yang Aman & Lembut"}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4A5D58]">
          {user
            ? "Catatan refleksimu tersimpan privat & terisolasi khusus untuk akunmu, lengkap dengan analisis AI yang menyapa secara personal."
            : "Tuliskan apa yang sedang kamu rasakan secara sukarela. Sistem melakukan penyaringan keselamatan terlebih dahulu dan menyusun refleksi Islami dengan pendekatan Qaulan Maisura."}
        </p>

        {!authLoading && !user && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C5A059]/40 bg-white/55 px-4 py-3 text-xs text-[#4A5D58]">
            <div className="flex items-center gap-2">
              <LockKeyhole className="h-4 w-4 shrink-0 text-[#2C6E58]" strokeWidth={1.6} />
              <span>
                Kamu sedang di <strong className="text-[#1E2D2A]">Mode Tamu</strong> (tersimpan lokal di browser ini). Masuk atau daftar untuk personalisasi &amp; penyimpanan privat per akun.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/masuk"
                className="rounded-xl bg-[#2C6E58] px-3.5 py-1.5 font-semibold text-[#F9F6F0] hover:bg-[#215443]"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="rounded-xl border border-white/80 bg-white/80 px-3.5 py-1.5 font-semibold text-[#1E2D2A] hover:bg-white"
              >
                Daftar
              </Link>
            </div>
          </div>
        )}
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
            {user
              ? "Privasi (Amanah): Riwayat ini tersimpan privat hanya untuk akunmu dan dapat kamu hapus kapan saja."
              : "Privasi (Amanah): Riwayat mode tamu disimpan hanya di browser perangkatmu (localStorage), bukan di publik."}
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

      {loading && (
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4 animate-pulse">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#2C6E58]">
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
            <span>
              Menyaring keamanan catatan dan menyusun refleksi Islami untukmu...
            </span>
          </div>
          <div className="h-3 w-2/3 rounded-full bg-[#2C6E58]/15" />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="h-20 rounded-2xl bg-white/55" />
            <div className="h-20 rounded-2xl bg-white/55" />
          </div>
        </section>
      )}

      {result && result.is_off_topic && (
        <section className="rounded-3xl border border-amber-300/80 bg-amber-50/75 p-6 backdrop-blur-lg shadow-glass sm:p-7 space-y-2.5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              strokeWidth={1.7}
            />
            <div>
              <h2 className="font-display text-lg font-semibold text-amber-950">
                Di Luar Konteks Jurnal Refleksi
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
                {result.empathic_message}
              </p>
            </div>
          </div>
        </section>
      )}

      {result && !result.is_off_topic && result.stop_self_reflection && (
        <section className="rounded-3xl border border-rose-300/80 bg-rose-50/75 p-6 backdrop-blur-lg shadow-glass sm:p-7 space-y-4">
          <RiskSpectrumBar
            level={result.risk_level}
            score={result.risk_score}
            reason={result.triage_reason}
          />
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

      {result && !result.is_off_topic && !result.stop_self_reflection && result.analysis_card && (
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
            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${
                RISK_META[normalizeRiskLevel(result.risk_level)].badgeClass
              }`}
            >
              Kategori: {RISK_META[normalizeRiskLevel(result.risk_level)].label}
            </span>
          </div>

          <RiskSpectrumBar
            level={result.risk_level}
            score={result.risk_score}
            reason={result.triage_reason}
          />

          {result.help_resources.length > 0 && (
            <div className="rounded-2xl border border-orange-300/80 bg-orange-50/75 p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <HeartHandshake
                  className="mt-0.5 h-5 w-5 shrink-0 text-orange-700"
                  strokeWidth={1.7}
                />
                <div>
                  <h3 className="text-sm font-semibold text-orange-950">
                    Dukungan Konselor &amp; Profesional Sangat Dianjurkan
                  </h3>
                  {result.empathic_message && (
                    <p className="mt-1 text-xs leading-relaxed text-orange-900">
                      {result.empathic_message}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {result.help_resources.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-orange-200/80 bg-white/85 p-3 text-xs"
                  >
                    <p className="font-semibold text-[#1E2D2A]">{item.name}</p>
                    <p className="mt-0.5 text-[#4A5D58]">{item.contact}</p>
                  </div>
                ))}
              </div>
              <div>
                <Link
                  href="/bantuan"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-800"
                >
                  <HeartHandshake className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Lihat Semua Layanan Bantuan</span>
                </Link>
              </div>
            </div>
          )}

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

      {(authLoading || historyLoading) && (
        <section className="space-y-4">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 animate-pulse">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[#2C6E58]">
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
                <span>Memuat status akumulasi &amp; riwayat jurnalmu...</span>
              </div>
              <div className="h-6 w-24 rounded-full bg-[#2C6E58]/15" />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <div className="h-2 rounded-full bg-[#1E2D2A]/15" />
              <div className="h-2 rounded-full bg-[#1E2D2A]/10" />
              <div className="h-2 rounded-full bg-[#1E2D2A]/10" />
              <div className="h-2 rounded-full bg-[#1E2D2A]/10" />
            </div>
            <div className="h-10 rounded-2xl bg-white/50" />
          </div>

          <div className="grid gap-3 animate-pulse">
            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="h-3 w-44 rounded-full bg-[#1E2D2A]/15" />
              <div className="h-4 w-5/6 rounded-full bg-[#1E2D2A]/10" />
            </div>
            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="h-3 w-40 rounded-full bg-[#1E2D2A]/15" />
              <div className="h-4 w-3/4 rounded-full bg-[#1E2D2A]/10" />
            </div>
          </div>
        </section>
      )}

      {!authLoading && !historyLoading && history.length > 0 && (
        <section className="space-y-4">
          {(() => {
            const cumulative = user
              ? accountCumulative
              : deriveLegacyCumulative(history);
            return cumulative ? <CumulativeStatusCard status={cumulative} /> : null;
          })()}

          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#1E2D2A]">
              {user
                ? `Riwayat Jurnal Akun (${history.length})`
                : `Riwayat Jurnal Lokal (${history.length})`}
            </h2>
            <button
              type="button"
              onClick={handleClearHistory}
              className="glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#4A5D58] transition hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{user ? "Hapus Semua Riwayat" : "Hapus Riwayat Lokal"}</span>
            </button>
          </div>
          <div className="grid gap-3">
            {history.slice(0, 8).map((entry) => (
              <div
                key={entry.id}
                className="glass-panel rounded-2xl p-4 text-sm"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#4A5D58]">
                  <span>
                    {new Date(entry.created_at).toLocaleString("id-ID")} · Mood:{" "}
                    {entry.mood_hint}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        RISK_META[normalizeRiskLevel(entry.response.risk_level)].badgeClass
                      }`}
                    >
                      {RISK_META[normalizeRiskLevel(entry.response.risk_level)].label}
                    </span>
                    {user && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry.id)}
                        title="Hapus catatan ini"
                        className="rounded-lg p-1 text-[#4A5D58] transition hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </button>
                    )}
                  </div>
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
