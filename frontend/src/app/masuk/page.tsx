"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LockKeyhole, LogIn, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { loginUser } from "@/lib/api";

export default function MasukPage() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const resp = await loginUser({ email, password });
      setUser(resp.user);
      router.push("/jurnal");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal masuk. Periksa kembali datamu."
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
            <LockKeyhole className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#1E2D2A]">
            Masuk ke Sakinah-AI
          </h1>
          <p className="text-xs leading-relaxed text-[#4A5D58]">
            Akses jurnal muhasabah pribadimu yang terisolasi per akun, lengkap
            dengan refleksi &amp; akumulasi kondisi terpersonalisasi.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Email
            </label>
            <input
              id="login-email"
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
              htmlFor="login-password"
              className="block text-xs font-semibold text-[#1E2D2A]"
            >
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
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
                <span>Memverifikasi...</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" strokeWidth={1.7} />
                <span>Masuk</span>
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
              <strong className="text-[#1E2D2A]">Keamanan Sesi:</strong> Sesi
              menggunakan cookie <code>HttpOnly</code> bertanda tangan (aman dari
              akses skrip), dan kamu tetap bebas menghapus seluruh riwayat atau
              akun kapan saja.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-[#4A5D58]">
          Belum punya akun?{" "}
          <Link
            href="/daftar"
            className="font-semibold text-[#2C6E58] underline-offset-2 hover:underline"
          >
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
