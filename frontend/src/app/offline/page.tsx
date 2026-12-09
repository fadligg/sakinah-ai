"use client";

import Link from "next/link";
import { BookOpen, Compass, HeartHandshake, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-xl space-y-6 pb-8">
      <div className="glass-panel rounded-3xl p-7 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/75 text-[#2C6E58] shadow-sm">
          <WifiOff className="h-6 w-6" strokeWidth={1.6} />
        </div>
        <h1 className="font-display text-2xl font-semibold text-[#1E2D2A]">
          Koneksi Internet Sedang Terputus
        </h1>
        <p className="text-sm leading-relaxed text-[#4A5D58]">
          Tarik napas perlahan sejenak. Fitur AI online (Jurnal &amp; Chat
          Tadabbur) membutuhkan koneksi internet, namun kamu tetap bisa membuka
          halaman tenang dan direktori bantuan di perangkat ini.
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/tracker"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2C6E58] px-4 py-2.5 text-xs font-semibold text-[#F9F6F0] shadow-emerald-glow"
          >
            <Compass className="h-4 w-4" strokeWidth={1.6} />
            <span>Dzikir &amp; Tenang</span>
          </Link>
          <Link
            href="/bantuan"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/75 bg-white/70 px-4 py-2.5 text-xs font-semibold text-[#1E2D2A]"
          >
            <HeartHandshake className="h-4 w-4 text-[#C5A059]" strokeWidth={1.6} />
            <span>Direktori Bantuan</span>
          </Link>
          <Link
            href="/edukasi"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/75 bg-white/70 px-4 py-2.5 text-xs font-semibold text-[#1E2D2A]"
          >
            <BookOpen className="h-4 w-4 text-[#2C6E58]" strokeWidth={1.6} />
            <span>Edukasi Jiwa</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
