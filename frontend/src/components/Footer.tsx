import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function Footer() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-6xl px-4 pb-10 sm:px-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="glass-subtle flex flex-col gap-4 rounded-2xl border border-[#C5A059]/35 bg-[#E8D5B5]/25 p-4 text-sm text-[#1E2D2A] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[#C5A059]"
              strokeWidth={1.6}
            />
            <p className="leading-relaxed text-[#4A5D58]">
              <strong className="font-semibold text-[#1E2D2A]">
                Batasan Layanan:
              </strong>{" "}
              Sakinah-AI adalah ruang edukasi kesehatan mental dan pendamping
              refleksi berbasis nilai Islam. Sistem ini{" "}
              <strong className="font-semibold text-[#1E2D2A]">
                tidak mendiagnosis
              </strong>
              , tidak memberikan terapi/obat, dan bukan pengganti psikolog atau
              psikiater.
            </p>
          </div>
          <Link
            href="/bantuan"
            className="shrink-0 rounded-xl bg-[#2C6E58] px-4 py-2.5 text-center text-xs font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
          >
            Lihat Direktori Bantuan
          </Link>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-white/60 pt-5 text-xs text-[#4A5D58] sm:flex-row sm:items-center">
          <p>
            Sakinah-AI · Project Akhir ICT dan Islam · Teknik Informatika UIN
            Sunan Gunung Djati Bandung
          </p>
          <p className="font-medium text-[#1E2D2A]/80">
            Prinsip: Hifz al-Nafs · Hifz al-&apos;Aql · Qaulan Maisura · Tawazun
            · Amanah
          </p>
        </div>
      </div>
    </footer>
  );
}
