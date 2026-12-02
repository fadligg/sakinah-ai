import Link from "next/link";
import {
  BookOpen,
  Compass,
  HeartHandshake,
  NotebookPen,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const FEATURES = [
  {
    href: "/edukasi",
    title: "Edukasi Kesehatan Mental",
    desc: "Materi Tazkiyatun Nafs, Tawazun, dan literasi anti-stigma yang memadukan ilmu psikologi dan nilai Islam.",
    icon: BookOpen,
  },
  {
    href: "/jurnal",
    title: "Jurnal Muhasabah & Reframing",
    desc: "Tuliskan refleksi secara privat dan dapatkan Kartu Analisis emosi serta sudut pandang Islami yang tidak menghakimi.",
    icon: NotebookPen,
  },
  {
    href: "/tadabbur",
    title: "Tadabbur & Al-Matsurat (RAG)",
    desc: "Temukan ayat Al-Qur'an, hadis, dan doa dari korpus terkurasi beserta sumbernya sesuai kondisi hati.",
    icon: Sparkles,
  },
  {
    href: "/tracker",
    title: "Sakinah Tracker",
    desc: "Pantau kondisi harian, kualitas tidur, mindful wudhu, dan jurnal syukur secara privat di perangkatmu.",
    icon: Compass,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-sakinah-forest p-8 text-white shadow-sm sm:p-10">
        <span className="inline-block rounded-full border border-sakinah-gold/40 bg-sakinah-gold/15 px-3 py-1 text-xs font-medium text-sakinah-gold">
          ICT dan Islam · Prototipe Sakinah-AI
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl">
          Edukasi kesehatan mental dengan nilai Islam dan AI pendamping refleksi.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-emerald-100/90 sm:text-base">
          Sakinah-AI hadir sebagai ruang refleksi yang lembut (*Qaulan Maisura*),
          membantu menyeimbangkan ikhtiar spiritual dan profesional (*Tawazun*),
          serta menjaga amanah privasi datamu.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/jurnal"
            className="rounded-xl bg-sakinah-gold px-5 py-3 text-sm font-semibold text-sakinah-forestDark transition hover:bg-amber-400"
          >
            Mulai Jurnal Muhasabah
          </Link>
          <Link
            href="/edukasi"
            className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/20"
          >
            Baca Materi Edukasi
          </Link>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          return (
            <Link
              key={feat.href}
              href={feat.href}
              className="group rounded-2xl border border-sakinah-sage bg-white p-6 transition hover:border-sakinah-forest/40 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sakinah-forest/10 text-sakinah-forest transition group-hover:bg-sakinah-forest group-hover:text-white">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-sakinah-ink">
                {feat.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-sakinah-muted">
                {feat.desc}
              </p>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-sakinah-sage bg-white p-6">
          <div className="flex items-center gap-2 text-sakinah-forest">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="font-display text-lg font-semibold">
              Prinsip Keselamatan & Privasi
            </h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-sakinah-muted">
            <li>• Bukan alat diagnosis klinis, terapi, atau pengganti psikolog.</li>
            <li>
              • Penyaringan urgensi (*triage*) otomatis mengarahkan kondisi
              krisis ke bantuan manusia.
            </li>
            <li>
              • Riwayat jurnal dan *tracker* disimpan lokal di browser perangkatmu.
            </li>
          </ul>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
          <div>
            <div className="flex items-center gap-2 text-sakinah-forest">
              <HeartHandshake className="h-5 w-5" />
              <h3 className="font-display text-lg font-semibold">
                Membutuhkan Pendampingan Manusia?
              </h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-sakinah-muted">
              Mencari bantuan konselor kampus, psikolog, atau Puskesmas adalah
              bagian dari ikhtiar menjaga amanah jiwa dan akal.
            </p>
          </div>
          <Link
            href="/bantuan"
            className="mt-4 inline-flex w-fit items-center gap-2 rounded-xl bg-sakinah-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-sakinah-forestDark"
          >
            Buka Direktori Bantuan Profesional
          </Link>
        </div>
      </section>
    </div>
  );
}
