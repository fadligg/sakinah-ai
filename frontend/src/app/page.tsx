import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Feather,
  HeartHandshake,
  MessageCircleHeart,
  MoonStar,
  NotebookPen,
  Quote,
  ShieldCheck,
  Sparkles,
  SunMedium,
} from "lucide-react";
import { TadabburChatBox } from "@/components/TadabburChatBox";

const ISLAMIC_QUOTES = [
  {
    source: "QS. Ar-Ra'd [13]: 28",
    arabic: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    translation:
      "Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.",
    note: "Menjadikan dzikir sebagai jangkar saat pikiran terasa ramai dan cemas.",
    icon: MoonStar,
  },
  {
    source: "QS. Al-Insyirah [94]: 5–6",
    arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    translation:
      "Maka sesungguhnya bersama kesulitan ada kemudahan. Sesungguhnya bersama kesulitan ada kemudahan.",
    note: "Kesulitan tidak pernah hadir sendirian; kelapangan selalu Allah sertakan.",
    icon: SunMedium,
  },
  {
    source: "QS. Al-Isra [17]: 28 · Qaulan Maisura",
    arabic: "وَقُلْ لَهُمْ قَوْلًا مَيْسُورًا",
    translation:
      "Dan ucapkanlah kepada mereka perkataan yang lembut, baik, dan menenangkan.",
    note: "Refleksi diri dimulai dari tutur kata yang lemah lembut terhadap jiwa sendiri.",
    icon: Feather,
  },
];

const EDUCATION_AND_FEATURE_CARDS = [
  {
    href: "/edukasi",
    tag: "Literasi Jiwa",
    title: "Edukasi Jiwa & Anti-Stigma",
    desc: "Memahami kesehatan mental melalui integrasi ilmu psikologi modern, Tazkiyatun Nafs, dan prinsip Maqashid Syariah.",
    icon: BookOpen,
  },
  {
    href: "/jurnal",
    tag: "Muhasabah Privat",
    title: "Jurnal Refleksi AI",
    desc: "Uraikan isi hatimu secara privat dan dapatkan Kartu Analisis emosi, pola pikir, serta reframing Islami yang lembut.",
    icon: NotebookPen,
  },
  {
    href: "/tadabbur",
    tag: "Korpus Terverifikasi",
    title: "Tadabbur Al-Qur'an & Hadis",
    desc: "Telusuri ayat, hadis, dan doa Al-Matsurat sesuai kondisi perasaanmu lengkap dengan sumber rujukan yang jelas.",
    icon: Sparkles,
  },
  {
    href: "/tracker",
    tag: "Ketenangan Harian",
    title: "Dzikir & Tenang (Tracker)",
    desc: "Latihan napas sadar, hitungan dzikir ringan, pantauan suasana hati, mindful wudhu, dan jurnal syukur harian.",
    icon: Compass,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-12 pb-6 sm:space-y-16">
      {/* Hero Section */}
      <section className="glass-panel relative overflow-hidden rounded-3xl px-6 py-10 sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#E8D5B5]/45 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-8 h-52 w-52 rounded-full bg-[#A3C9B8]/40 blur-3xl" />

        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-white/60 px-4 py-1.5 text-xs font-medium text-[#1E2D2A] shadow-sm backdrop-blur-md">
            <Sparkles
              className="h-3.5 w-3.5 text-[#C5A059]"
              strokeWidth={1.6}
            />
            <span>Edukasi Kesehatan Mental Islami &amp; AI Pendamping Refleksi</span>
          </span>

          <h1 className="mt-6 font-display text-3xl font-semibold leading-tight tracking-tight text-[#1E2D2A] sm:text-5xl sm:leading-[1.15]">
            Ruang Teduh untuk Hati yang Lelah, Ditemani{" "}
            <span className="italic text-[#2C6E58]">Refleksi &amp; Hikmah</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#4A5D58] sm:text-base">
            Tidak apa-apa jika hari ini terasa berat,
            <br />
            Sakinah-AI hadir dengan <em>Qaulan Maisura</em> sebagai sahabat,
            <br />
            Membantumu bercerita dan menata emosi yang penat,
            <br />
            Hingga ketenangan jiwa kembali melekat lewat hikmah Al-Qur&apos;an dan
            Hadis yang tepat.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="#refleksi-chat"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2C6E58] px-6 py-3.5 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
            >
              <MessageCircleHeart className="h-4 w-4" strokeWidth={1.7} />
              <span>Mulai Bercerita dengan AI Refleksi</span>
            </a>
            <Link
              href="/edukasi"
              className="glass-card-interactive inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-[#1E2D2A]"
            >
              <span>Jelajahi Edukasi Jiwa</span>
              <ArrowRight className="h-4 w-4 text-[#2C6E58]" strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </section>

      {/* Antarmuka Chat AI PendaTidak apa-apa jika hari ini terasa bermping Refleksi */}
      <section id="refleksi-chat" className="scroll-mt-28 space-y-4">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#C5A059]">
            <MoonStar className="h-3.5 w-3.5" strokeWidth={1.6} />
            AI Pendamping Refleksi
          </span>
          <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1E2D2A] sm:text-3xl">
            Curahkan Pikiranmu di Ruang Kaca yang Tenang
          </h2>
          <p className="mt-2 text-sm text-[#4A5D58]">
            Sampaikan apa yang sedang membebani pikiranmu, dan dapatkan respons
            reflektif beserta rujukan ayat atau hadis yang menenangkan.
          </p>
        </div>

        <TadabburChatBox />
      </section>

      {/* Kutipan Islami Penenang Hati */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#C5A059]">
              <Quote className="h-3.5 w-3.5" strokeWidth={1.6} />
              Kutipan Islami &amp; Tadabbur
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1E2D2A] sm:text-3xl">
              Lentera Ayat untuk Menenangkan Jiwa
            </h2>
          </div>
          <Link
            href="/tadabbur"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C6E58] transition hover:text-[#215443]"
          >
            <span>Lihat semua di ruang Tadabbur</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {ISLAMIC_QUOTES.map((quote) => {
            const Icon = quote.icon;
            return (
              <article
                key={quote.source}
                className="glass-card-interactive flex flex-col justify-between rounded-3xl p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#C5A059]/40 bg-[#C5A059]/10 text-[#C5A059]">
                      <Icon className="h-5 w-5" strokeWidth={1.4} />
                    </span>
                    <span className="rounded-full border border-[#C5A059]/35 bg-white/55 px-3 py-1 text-[11px] font-medium text-[#1E2D2A]">
                      {quote.source}
                    </span>
                  </div>

                  <p
                    dir="rtl"
                    className="font-arab rounded-2xl border border-white/65 bg-white/50 px-4 py-3 text-right text-2xl leading-loose text-[#1E2D2A]"
                  >
                    {quote.arabic}
                  </p>

                  <p className="font-display text-base italic leading-relaxed text-[#1E2D2A]">
                    &ldquo;{quote.translation}&rdquo;
                  </p>
                </div>

                <p className="mt-4 border-t border-white/60 pt-3.5 text-xs leading-relaxed text-[#4A5D58]">
                  {quote.note}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Kartu Edukasi & Fitur Utama */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#C5A059]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
            Ekosistem Kesejahteraan Jiwa
          </span>
          <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1E2D2A] sm:text-3xl">
            Ikhtiar Seimbang antara Ilmu, Refleksi, dan Ibadah
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {EDUCATION_AND_FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="glass-card-interactive group flex flex-col justify-between rounded-3xl p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C5A059]/45 bg-white/60 text-[#2C6E58] transition group-hover:border-[#C5A059] group-hover:bg-[#2C6E58] group-hover:text-[#F9F6F0]">
                      <Icon className="h-5 w-5" strokeWidth={1.45} />
                    </div>
                    <span className="rounded-full border border-[#C5A059]/40 bg-[#C5A059]/10 px-3 py-1 text-[11px] font-medium text-[#1E2D2A]">
                      {card.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-semibold text-[#1E2D2A]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5D58]">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C6E58]">
                  <span>Buka halaman</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition group-hover:translate-x-1"
                    strokeWidth={1.7}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Keselamatan & Pendampingan Profesional */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="glass-panel rounded-3xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#2C6E58]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C5A059]/40 bg-white/60">
              <ShieldCheck
                className="h-4 w-4 text-[#C5A059]"
                strokeWidth={1.6}
              />
            </div>
            <h3 className="font-display text-lg font-semibold text-[#1E2D2A]">
              Prinsip Keselamatan &amp; Amanah Privasi
            </h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#4A5D58]">
            <li>
              • Bukan alat diagnosis klinis, terapi medis, atau pengganti
              psikolog/psikiater.
            </li>
            <li>
              • Penyaringan urgensi (<em>triage</em>) otomatis mengarahkan
              kondisi krisis ke bantuan manusia profesional.
            </li>
            <li>
              • Riwayat jurnal muhasabah dan <em>tracker</em> disimpan privat di
              browser perangkatmu sendiri.
            </li>
          </ul>
        </div>

        <div className="glass-panel flex flex-col justify-between rounded-3xl bg-gradient-to-br from-white/55 via-white/40 to-[#A3C9B8]/25 p-6 sm:p-7">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C5A059]/40 bg-white/60">
                <HeartHandshake
                  className="h-4 w-4 text-[#C5A059]"
                  strokeWidth={1.6}
                />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#1E2D2A]">
                Membutuhkan Pendampingan Manusia?
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4A5D58]">
              Sesuai prinsip <em>Tawazun</em>, berkonsultasi dengan konselor
              kampus, psikolog klinis, atau layanan kesehatan terdekat adalah
              bagian dari ikhtiar mulia menjaga amanah jiwa dan akal.
            </p>
          </div>
          <Link
            href="/bantuan"
            className="mt-5 inline-flex w-fit items-center gap-2 rounded-2xl bg-[#2C6E58] px-5 py-3 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
          >
            <HeartHandshake className="h-4 w-4" strokeWidth={1.6} />
            <span>Buka Direktori Bantuan Profesional</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
