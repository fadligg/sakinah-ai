import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-sakinah-sage bg-sakinah-sand/70">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <p>
              <strong>Batasan Layanan:</strong> Sakinah-AI adalah platform
              edukasi kesehatan mental dan pendamping refleksi berbasis nilai
              Islam. Sistem ini <strong>tidak mendiagnosis</strong>, tidak
              memberikan terapi/obat, dan bukan pengganti psikolog atau
              psikiater.
            </p>
          </div>
          <Link
            href="/bantuan"
            className="shrink-0 rounded-lg bg-sakinah-forest px-4 py-2 text-center text-xs font-semibold text-white hover:bg-sakinah-forestDark"
          >
            Lihat Direktori Bantuan
          </Link>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 text-xs text-sakinah-muted sm:flex-row sm:items-center">
          <p>
            Sakinah-AI · Project Akhir ICT dan Islam · Teknik Informatika UIN
            Sunan Gunung Djati Bandung
          </p>
          <p>Prinsip: Hifz al-Nafs · Hifz al-&apos;Aql · Qaulan Maisura · Tawazun · Amanah</p>
        </div>
      </div>
    </footer>
  );
}
