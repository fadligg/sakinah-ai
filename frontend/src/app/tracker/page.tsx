"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Compass, Trash2 } from "lucide-react";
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

export default function TrackerPage() {
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [moodScore, setMoodScore] = useState(3);
  const [sleepQuality, setSleepQuality] = useState<"Kurang" | "Cukup" | "Baik">("Cukup");
  const [mindfulWudhu, setMindfulWudhu] = useState(false);
  const [gratitudeNote, setGratitudeNote] = useState("");
  const [logs, setLogs] = useState<TrackerLogEntry[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);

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

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-sakinah-forest/10 px-3 py-1 text-xs font-medium text-sakinah-forest">
          <Compass className="h-3.5 w-3.5" />
          Sakinah Tracker
        </div>
        <h1 className="font-display text-3xl font-bold text-sakinah-ink">
          Pemantauan Kebiasaan & Refleksi Harian
        </h1>
        <p className="max-w-2xl text-sm text-sakinah-muted">
          Catat kondisi harianmu secara sederhana: suasana hati, kualitas tidur,
          latihan <em>mindful wudhu</em>, dan hal yang disyukuri. Semua data
          disimpan lokal di perangkatmu.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-sakinah-sage bg-white p-6 shadow-sm space-y-5"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-sakinah-ink">
              Tanggal
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-sakinah-sage bg-sakinah-cream/40 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-sakinah-ink">
              Kualitas Tidur
            </label>
            <div className="mt-1.5 flex gap-2">
              {(["Kurang", "Cukup", "Baik"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSleepQuality(opt)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    sleepQuality === opt
                      ? "border-sakinah-forest bg-sakinah-forest text-white"
                      : "border-sakinah-sage bg-sakinah-cream/40 text-sakinah-muted"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-sakinah-ink">
            Skrining Suasana Hati Mandiri:{" "}
            <span className="font-semibold text-sakinah-forest">
              {moodScore}/5 ({MOOD_LABELS[moodScore]})
            </span>
          </label>
          <input
            type="range"
            min={1}
            max={5}
            value={moodScore}
            onChange={(e) => setMoodScore(Number(e.target.value))}
            className="mt-2 w-full accent-sakinah-forest"
          />
          <div className="flex justify-between text-[11px] text-sakinah-muted">
            <span>1 (Sangat Berat)</span>
            <span>3 (Netral)</span>
            <span>5 (Tenang)</span>
          </div>
        </div>

        <label className="flex items-center gap-3 rounded-xl border border-sakinah-sage bg-sakinah-cream/50 p-3.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={mindfulWudhu}
            onChange={(e) => setMindfulWudhu(e.target.checked)}
            className="h-4 w-4 accent-sakinah-forest"
          />
          <span>
            Saya sudah meluangkan <strong>Mindful Wudhu</strong> hari ini
            (berwudhu dengan penuh kesadaran & ketenangan).
          </span>
        </label>

        <div>
          <label
            htmlFor="gratitude"
            className="block text-sm font-medium text-sakinah-ink"
          >
            Jurnal Syukur Hari Ini
          </label>
          <input
            id="gratitude"
            type="text"
            value={gratitudeNote}
            onChange={(e) => setGratitudeNote(e.target.value)}
            placeholder="Contoh: Alhamdulillah masih bisa beristirahat dan berbincang dengan teman baik."
            className="mt-1.5 w-full rounded-xl border border-sakinah-sage bg-sakinah-cream/40 px-3.5 py-2.5 text-sm focus:border-sakinah-forest focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-xl bg-sakinah-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-sakinah-forestDark"
          >
            Simpan Check-In Harian
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Tersimpan secara privat di perangkatmu.
            </span>
          )}
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-sakinah-ink">
            Catatan 7 Hari Terakhir ({logs.length})
          </h2>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sakinah-sage bg-white px-3 py-1.5 text-xs text-sakinah-muted hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Data Lokal
            </button>
          )}
        </div>

        {logs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-sakinah-sage bg-white p-6 text-center text-sm text-sakinah-muted">
            Belum ada catatan check-in tersimpan.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {logs.slice(0, 7).map((log) => (
              <div
                key={log.date}
                className="rounded-xl border border-sakinah-sage bg-white p-4 text-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sakinah-forest">
                    {log.date}
                  </span>
                  <span className="rounded-full bg-sakinah-sand px-2.5 py-0.5 text-xs font-medium">
                    Mood {log.mood_score}/5
                  </span>
                </div>
                <p className="text-xs text-sakinah-muted">
                  Tidur: <strong>{log.sleep_quality}</strong> · Mindful Wudhu:{" "}
                  <strong>{log.mindful_wudhu ? "Ya" : "Belum"}</strong>
                </p>
                <p className="text-xs text-sakinah-ink">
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
