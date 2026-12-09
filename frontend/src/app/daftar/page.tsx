"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { PasswordInput } from "@/components/PasswordInput";
import { registerUser } from "@/lib/api";

export default function DaftarPage() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError(
        "Kata sandi minimal 8 karakter dan harus mengandung kombinasi huruf serta angka."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok dengan kata sandi.");
      return;
    }

    setLoading(true);
    try {
      const resp = await registerUser({
        display_name: displayName.trim(),
        email: email.trim(),
        password,
      });
      setUser(resp.user);
      router.push("/jurnal");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mendaftar. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 pb-8">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/75 text-[#2C6E58] shadow-sm">
            <UserPlus className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#1E2D2A]">
            Buat Akun Sakinah-AI
          </h1>
          <p className="text-xs leading-relaxed text-[#4A5D58]">
            Dapatkan pengalaman muhasabah &amp; Tadabbur AI yang menyapa secara
            personal serta simpan riwayat jurnal privat per akun.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reg-name"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Nama Panggilan
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              maxLength={50}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Contoh: Alya atau Raka"
              className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@contoh.com"
              className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Kata Sandi
            </label>
            <PasswordInput
              id="reg-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
              placeholder="Minimal 8 karakter (huruf & angka)"
            />
          </div>

          <div>
            <label
              htmlFor="reg-confirm-password"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Konfirmasi Kata Sandi
            </label>
            <PasswordInput
              id="reg-confirm-password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Ulangi kata sandi di atas"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/85 px-3.5 py-2.5 text-xs text-rose-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2C6E58] px-5 py-3 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mendaftarkan Akun...</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" strokeWidth={1.7} />
                <span>Daftar &amp; Mulai Refleksi</span>
              </>
            )}
          </button>
        </form>

        <div className="rounded-2xl border border-white/70 bg-white/45 p-3.5 text-[11px] leading-relaxed text-[#4A5D58]">
          <div className="flex items-start gap-2">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#2C6E58]"
              strokeWidth={1.7}
            />
            <p>
              <strong className="text-[#1E2D2A]">Prinsip Privasi Amanah:</strong>{" "}
              Kata sandi di-hash dengan <code>scrypt</code> + random salt, kami
              hanya menyimpan data minimal, dan email tidak pernah dikirim ke
              layanan AI eksternal.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-[#4A5D58]">
          Sudah punya akun?{" "}
          <Link
            href="/masuk"
            className="font-semibold text-[#2C6E58] underline-offset-2 hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
