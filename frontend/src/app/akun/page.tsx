"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { deleteAccount, updatePreferences } from "@/lib/api";

export default function AkunPage() {
  const router = useRouter();
  const { user, loading, setUser } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name);
    }
  }, [user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const updated = await updatePreferences({
        display_name: displayName.trim(),
      });
      setUser(updated);
      setNotice("Profil akun berhasil diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
      setUser(null);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus akun.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center text-sm text-[#4A5D58]">
        Memuat profil akun...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg glass-panel rounded-3xl p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#1E2D2A]">
          Kamu Belum Masuk
        </h1>
        <p className="text-sm text-[#4A5D58]">
          Silakan masuk atau daftar untuk mengatur profil dan mengelola privasi
          akunmu.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/masuk"
            className="rounded-xl bg-[#2C6E58] px-5 py-2.5 text-sm font-semibold text-[#F9F6F0]"
          >
            Masuk
          </Link>
          <Link
            href="/daftar"
            className="rounded-xl border border-white/75 bg-white/60 px-5 py-2.5 text-sm font-semibold text-[#1E2D2A]"
          >
            Daftar
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/75 text-[#2C6E58]">
            <UserCog className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#1E2D2A]">
              Profil &amp; Privasi Akun
            </h1>
            <p className="text-xs text-[#4A5D58]">
              Email terdaftar:{" "}
              <strong className="text-[#1E2D2A]">{user.email}</strong>
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="pref-name"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Nama Panggilan
            </label>
            <input
              id="pref-name"
              type="text"
              required
              minLength={2}
              maxLength={50}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {notice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/85 px-3.5 py-2.5 text-xs text-rose-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#2C6E58] px-5 py-2.5 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" strokeWidth={1.6} />
            )}
            <span>Simpan Perubahan</span>
          </button>
        </form>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-[#2C6E58]"
            strokeWidth={1.6}
          />
          <div className="text-xs leading-relaxed text-[#4A5D58]">
            <p className="font-semibold text-[#1E2D2A]">
              Kontrol Privasi &amp; Penghapusan Data
            </p>
            <p className="mt-1">
              Seluruh catatan jurnalmu terisolasi khusus untuk akun ini. Kamu
              dapat menghapus masing-masing catatan di halaman Jurnal, atau
              menghapus akun beserta seluruh datamu secara permanen di bawah
              ini.
            </p>
          </div>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50/75 px-4 py-2 text-xs font-semibold text-rose-900 transition hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>Hapus Akun &amp; Semua Data Jurnal</span>
          </button>
        ) : (
          <div className="rounded-2xl border border-rose-300 bg-rose-50/90 p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs text-rose-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
              <p>
                Tindakan ini permanen dan akan menghapus akun serta seluruh
                riwayat jurnalmu tanpa bisa dikembalikan. Lanjutkan?
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Ya, Hapus Permanen</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-xl border border-white/70 bg-white px-4 py-2 text-xs font-medium text-[#1E2D2A]"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
