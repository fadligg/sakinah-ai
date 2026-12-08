"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Compass,
  MoonStar,
  RotateCcw,
  Sparkles,
  Trash2,
  Wind,
} from "lucide-react";
import {
  clearTrackerLogs,
  loadTrackerLogs,
  saveTrackerLog,
} from "@/lib/storage";
import { TrackerLogEntry } from "@/lib/types";

const MOOD_LABELS: Record<number, string> = {
  1: "Sangat Berat",
  2: "Cukup Lelah",
  3: "Netral",
  4: "Cukup Tenang",
  5: "Tenang & Bersyukur",
};

const DZIKIR_PHRASES = [
  {
    arabic: "سُبْحَانَ اللَّهِ",
    latin: "Subhanallah",
    meaning: "Mahasuci Allah",
  },
  {
    arabic: "الْحَمْدُ لِلَّهِ",
    latin: "Alhamdulillah",
    meaning: "Segala puji bagi Allah",
  },
  {
    arabic: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ",
    latin: "Astaghfirullahal 'Azhim",
    meaning: "Aku memohon ampun kepada Allah Yang Maha Agung",
  },
  {
    arabic: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
    latin: "Hasbunallahu wa ni'mal wakil",
    meaning: "Cukuplah Allah menjadi Penolong kami",
  },
];

export default function TrackerPage() {
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [moodScore, setMoodScore] = useState(3);
  const [sleepQuality, setSleepQuality] = useState<"Kurang" | "Cukup" | "Baik">(
    "Cukup"
  );
  const [mindfulWudhu, setMindfulWudhu] = useState(false);
  const [gratitudeNote, setGratitudeNote] = useState("");
  const [logs, setLogs] = useState<TrackerLogEntry[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);

  // Interactive Dzikir & Napas Tenang helper
  const [dzikirIndex, setDzikirIndex] = useState(0);
  const [dzikirCount, setDzikirCount] = useState(0);

  useEffect(() => {
    setLogs(loadTrackerLogs());
  }, []);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const updated = saveTrackerLog({
      date,
      mood_score: moodScore,
      sleep_quality: sleepQuality,
      mindful_wudhu: mindfulWudhu,
      gratitude_note: gratitudeNote.trim() || "-",
    });
    setLogs(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  }

  function handleClear() {
    clearTrackerLogs();
    setLogs([]);
  }

  const currentDzikir = DZIKIR_PHRASES[dzikirIndex];

  return (
    <div className="space-y-8 pb-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-white/60 px-3.5 py-1 text-xs font-medium text-[#1E2D2A]">
          <Compass className="h-3.5 w-3.5 text-[#C5A059]" strokeWidth={1.6} />
          <span>Dzikir &amp; Tenang · Sakinah Tracker</span>
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#1E2D2A] sm:text-4xl">
          Ruang Ketenangan, Dzikir &amp; Pemantauan Harian
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4A5D58]">
          Luangkan sejenak untuk menenangkan napas melalui dzikir ringan, lalu
          catat suasana hati, kualitas tidur, latihan <em>mindful wudhu</em>,
          dan rasa syukurmu secara privat di perangkat ini.
        </p>
      </div>

      {/* Dzikir & Napas Tenang Quick Companion */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MoonStar
                className="h-5 w-5 text-[#C5A059]"
                strokeWidth={1.5}
              />
              <h2 className="font-display text-lg font-semibold text-[#1E2D2A]">
                Tasbih Ketenangan Hati
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDzikirCount(0)}
              aria-label="Reset hitungan dzikir"
              className="glass-subtle inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs text-[#4A5D58] hover:text-[#1E2D2A]"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DZIKIR_PHRASES.map((item, idx) => (
              <button
                key={item.latin}
                type="button"
                onClick={() => {
                  setDzikirIndex(idx);
                  setDzikirCount(0);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  dzikirIndex === idx
                    ? "bg-[#2C6E58] text-[#F9F6F0]"
                    : "border border-white/65 bg-white/45 text-[#4A5D58] hover:bg-white/75"
                }`}
              >
                {item.latin}
              </button>
            ))}
          </div>

          <div className="glass-subtle rounded-2xl p-4 text-center space-y-1.5">
            <p dir="rtl" className="font-arab text-2xl text-[#1E2D2A]">
              {currentDzikir.arabic}
            </p>
            <p className="font-display text-sm italic text-[#2C6E58]">
              {currentDzikir.latin}
            </p>
            <p className="text-xs text-[#4A5D58]">{currentDzikir.meaning}</p>
          </div>

          <button
            type="button"
            onClick={() => setDzikirCount((c) => c + 1)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#2C6E58] px-5 py-3 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
          >
            <span>Ketuk untuk Berdzikir</span>
            <span className="rounded-xl bg-white/20 px-3 py-0.5 text-sm font-bold">
              {dzikirCount} ×
            </span>
          </button>
        </div>

        <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-[#C5A059]" strokeWidth={1.5} />
            <h2 className="font-display text-lg font-semibold text-[#1E2D2A]">
              Panduan Napas Tafakkur (4–4–6)
            </h2>
          </div>

          <div className="space-y-3 text-sm text-[#4A5D58]">
            <div className="glass-subtle rounded-2xl p-3.5">
              <p className="font-semibold text-[#1E2D2A]">
                1. Tarik Napas Lembut (4 detik)
              </p>
              <p className="mt-0.5 text-xs">
                Hadirkan rasa syukur atas nikmat udara dan kehidupan dari Allah.
              </p>
            </div>
            <div className="glass-subtle rounded-2xl p-3.5">
              <p className="font-semibold text-[#1E2D2A]">
                2. Tahan Perlahan (4 detik)
              </p>
              <p className="mt-0.5 text-xs">
                Sadari bahwa kendali penuh berada di tangan Allah (Tawakal).
              </p>
            </div>
            <div className="glass-subtle rounded-2xl p-3.5">
              <p className="font-semibold text-[#1E2D2A]">
                3. Hembuskan Pelan (6 detik)
              </p>
              <p className="mt-0.5 text-xs">
                Lepaskan ketegangan di bahu dan dada sembari beristighfar dalam
                hati.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Check-In Form */}
      <form
        onSubmit={handleSave}
        className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#C5A059]" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-semibold text-[#1E2D2A]">
            Check-In Kondisi Harian
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#1E2D2A]">
              Tanggal
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="glass-input mt-1.5 w-full rounded-2xl px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E2D2A]">
              Kualitas Tidur
            </label>
            <div className="mt-1.5 flex gap-2">
              {(["Kurang", "Cukup", "Baik"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSleepQuality(opt)}
                  className={`flex-1 rounded-2xl px-3 py-2.5 text-xs font-medium transition ${
                    sleepQuality === opt
                      ? "bg-[#2C6E58] text-[#F9F6F0] shadow-emerald-glow"
                      : "border border-white/65 bg-white/45 text-[#4A5D58] hover:bg-white/75"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#1E2D2A]">
            Skrining Suasana Hati Mandiri:{" "}
            <span className="font-semibold text-[#2C6E58]">
              {moodScore}/5 ({MOOD_LABELS[moodScore]})
            </span>
          </label>
          <input
            type="range"
            min={1}
            max={5}
            value={moodScore}
            onChange={(e) => setMoodScore(Number(e.target.value))}
            className="mt-2.5 w-full accent-[#2C6E58]"
          />
          <div className="flex justify-between text-[11px] text-[#4A5D58]">
            <span>1 (Sangat Berat)</span>
            <span>3 (Netral)</span>
            <span>5 (Tenang)</span>
          </div>
        </div>

        <label className="glass-subtle flex cursor-pointer items-center gap-3 rounded-2xl p-4 text-sm text-[#1E2D2A]">
          <input
            type="checkbox"
            checked={mindfulWudhu}
            onChange={(e) => setMindfulWudhu(e.target.checked)}
            className="h-4 w-4 accent-[#2C6E58]"
          />
          <span>
            Saya sudah meluangkan <strong>Mindful Wudhu</strong> hari ini
            (berwudhu dengan penuh kesadaran &amp; ketenangan).
          </span>
        </label>

        <div>
          <label
            htmlFor="gratitude"
            className="block text-sm font-medium text-[#1E2D2A]"
          >
            Jurnal Syukur Hari Ini
          </label>
          <input
            id="gratitude"
            type="text"
            value={gratitudeNote}
            onChange={(e) => setGratitudeNote(e.target.value)}
            placeholder="Contoh: Alhamdulillah masih bisa beristirahat dan berbincang dengan teman baik."
            className="glass-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm placeholder:text-[#4A5D58]/70"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-2xl bg-[#2C6E58] px-6 py-3 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
          >
            Simpan Check-In Harian
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2C6E58]">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.7} />
              <span>Tersimpan secara privat di perangkatmu.</span>
            </span>
          )}
        </div>
      </form>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#1E2D2A]">
            Catatan 7 Hari Terakhir ({logs.length})
          </h2>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-[#4A5D58] transition hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Hapus Data Lokal</span>
            </button>
          )}
        </div>

        {logs.length === 0 ? (
          <p className="glass-panel rounded-3xl p-8 text-center text-sm text-[#4A5D58]">
            Belum ada catatan check-in tersimpan.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {logs.slice(0, 7).map((log) => (
              <div
                key={log.date}
                className="glass-card-interactive rounded-2xl p-5 text-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#2C6E58]">
                    {log.date}
                  </span>
                  <span className="rounded-full border border-[#C5A059]/40 bg-[#C5A059]/12 px-3 py-0.5 text-xs font-medium text-[#1E2D2A]">
                    Mood {log.mood_score}/5
                  </span>
                </div>
                <p className="text-xs text-[#4A5D58]">
                  Tidur:{" "}
                  <strong className="text-[#1E2D2A]">
                    {log.sleep_quality}
                  </strong>{" "}
                  · Mindful Wudhu:{" "}
                  <strong className="text-[#1E2D2A]">
                    {log.mindful_wudhu ? "Ya" : "Belum"}
                  </strong>
                </p>
                <p className="text-xs leading-relaxed text-[#1E2D2A]">
                  Syukur: &ldquo;{log.gratitude_note}&rdquo;
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
