import { JournalHistoryEntry, TrackerLogEntry } from "./types";

const JOURNAL_KEY = "sakinah_journals_v1";
const TRACKER_KEY = "sakinah_tracker_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadJournalHistory(): JournalHistoryEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    return raw ? (JSON.parse(raw) as JournalHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveJournalEntry(entry: JournalHistoryEntry): JournalHistoryEntry[] {
  const existing = loadJournalHistory();
  const updated = [entry, ...existing].slice(0, 30);
  if (isBrowser()) {
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function clearJournalHistory(): void {
  if (isBrowser()) {
    window.localStorage.removeItem(JOURNAL_KEY);
  }
}

export function loadTrackerLogs(): TrackerLogEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(TRACKER_KEY);
    return raw ? (JSON.parse(raw) as TrackerLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveTrackerLog(entry: TrackerLogEntry): TrackerLogEntry[] {
  const existing = loadTrackerLogs().filter((item) => item.date !== entry.date);
  const updated = [entry, ...existing].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  if (isBrowser()) {
    window.localStorage.setItem(TRACKER_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function clearTrackerLogs(): void {
  if (isBrowser()) {
    window.localStorage.removeItem(TRACKER_KEY);
  }
}
