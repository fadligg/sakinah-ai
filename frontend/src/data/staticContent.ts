import { EducationArticle, HelpResource, TadabburItem } from "@/lib/types";

export const FALLBACK_EDUCATION: EducationArticle[] = [
  {
    id: "anti-stigma-iman",
    title: "Meluruskan Stigma: Gangguan Mental Bukan Tanda Kurangnya Iman",
    category: "Literasi Kesehatan Mental",
    summary:
      "Memahami bahwa kondisi psikologis dipengaruhi faktor biologis, psikologis, dan sosial—bukan semata ukuran ketakwaan seseorang.",
    content: [
      "Di tengah masyarakat, masih sering muncul anggapan bahwa stres berkepanjangan, kecemasan berat, atau depresi terjadi karena seseorang kurang iman atau kurang bersyukur. Stigma ini membuat banyak orang merasa bersalah dan enggan mencari bantuan.",
      "Dalam tradisi keilmuan Islam klasik, ulama dan ilmuwan seperti Abu Zayd al-Balkhi dalam karyanya Masalih al-Abdan wa al-Anfus telah membedakan antara penyakit jasmani dan gangguan kejiwaan (al-a'rad al-nafsiyyah), serta menekankan bahwa keduanya dapat ditangani melalui pendekatan rasional, kebiasaan sehat, dan pendampingan.",
      "Merawat kesehatan mental adalah bagian dari menjaga akal (Hifz al-'Aql) dan menjaga jiwa (Hifz al-Nafs) dalam Maqashid Syariah.",
    ],
    references: [
      "Abu Zayd al-Balkhi — Teladan integrasi kesehatan jiwa dan fisik dalam tradisi Islam",
      "Prinsip Maqashid Syariah: Hifz al-Nafs dan Hifz al-'Aql",
    ],
  },
  {
    id: "tawazun-ikhtiar",
    title: "Tawazun: Keseimbangan Ikhtiar Spiritual dan Penanganan Profesional",
    category: "Landasan Syariah",
    summary:
      "Dzikir, doa, dan muhasabah berjalan beriringan dengan konsultasi medis atau psikologis, bukan saling menggantikan.",
    content: [
      "Islam mengajarkan prinsip Tawazun (keseimbangan). Dzikir dan doa membantu menenangkan hati (QS. Ar-Ra'd: 28), sementara berkonsultasi dengan konselor, psikolog, atau dokter adalah wujud ikhtiar nyata sebagaimana anjuran Nabi SAW untuk berobat (HR. Tirmidzi).",
      "Meminta bantuan manusia saat beban terasa melampaui kemampuan pribadi bukan tanda kelemahan iman, melainkan langkah bijak untuk menjaga amanah diri.",
    ],
    references: [
      "QS. Ar-Ra'd [13]: 28",
      "Rujukan Hadis Riwayat Tirmidzi tentang anjuran berobat (detail nomor hadis dalam proses verifikasi kurator)",
    ],
  },
  {
    id: "tazkiyatun-nafs-qaulan-maisura",
    title: "Tazkiyatun Nafs & Qaulan Maisura dalam Refleksi Diri",
    category: "Refleksi Islami",
    summary:
      "Melakukan muhasabah dengan bahasa yang lembut, jujur, dan tidak menghakimi perasaan diri sendiri.",
    content: [
      "Muhasabah sering disalahpahami sebagai menghukum diri sendiri secara keras. Padahal, prinsip Qaulan Maisura (QS. Al-Isra: 28) mengajarkan tutur kata yang baik, lembut, dan menenangkan.",
      "Saat menulis jurnal refleksi, akui emosi yang sedang hadir (sedih, lelah, cemas) tanpa menyangkalnya. Dari sana, bangun reframing bertahap dengan husnudzon dan tawakal.",
    ],
    references: [
      "QS. Al-Isra [17]: 28",
      "Konsep Tazkiyatun Nafs dalam refleksi kesehatan mental",
    ],
  },
  {
    id: "mengenal-stres-dan-krisis",
    title: "Membedakan Stres Harian dan Kondisi yang Membutuhkan Bantuan Profesional",
    category: "Panduan Keselamatan",
    summary:
      "Mengenali kapan latihan regulasi emosi mandiri cukup membantu dan kapan harus segera menghubungi konselor atau tenaga kesehatan.",
    content: [
      "Stres harian atau kelelahan (burnout) ringan umumnya masih memungkinkan seseorang beraktivitas dan terbantu oleh istirahat, manajemen waktu, latihan napas sadar (Tafakkur), serta dukungan sosial.",
      "Namun, apabila muncul kesedihan atau kecemasan berat berkepanjangan yang mengganggu tidur, makan, kuliah/kerja, atau muncul pikiran untuk menyakiti diri sendiri, segera hentikan penanganan mandiri dan hubungi konselor kampus, psikolog, Puskesmas, atau hotline darurat.",
    ],
    references: ["Panduan Triage dan Safety Guardrails Sakinah-AI"],
  },
];

export const FALLBACK_HELP_DIRECTORY: HelpResource[] = [
  {
    id: "konselor-uin-sgd",
    name: "Layanan Konseling Mahasiswa UIN Sunan Gunung Djati Bandung",
    category: "Konselor Kampus / UIN",
    description:
      "Pendampingan konseling akademik dan psikologis bagi mahasiswa di lingkungan UIN SGD Bandung.",
    contact: "[Isi nomor/tautan resmi unit konseling kampus setelah verifikasi tim]",
    availability: "Jam kerja (Senin–Jumat)",
    last_verified: "2026-12-02 (Menunggu verifikasi kontak resmi)",
  },
  {
    id: "puskesmas-terdekat",
    name: "Layanan Kesehatan Jiwa Puskesmas Terdekat",
    category: "Puskesmas / Layanan Primer",
    description:
      "Konsultasi awal kesehatan mental dan rujukan ke fasilitas kesehatan lanjutan dengan BPJS atau umum.",
    contact:
      "Kunjungi Puskesmas sesuai domisili atau hubungi 119 untuk informasi fasilitas kesehatan",
    availability: "Jam layanan Puskesmas setempat",
    last_verified: "2026-12-02",
  },
  {
    id: "psikolog-muslim",
    name: "Direktori Psikolog Klinis / Psikolog Muslim",
    category: "Psikolog Profesional",
    description:
      "Konsultasi psikologis terstruktur bersama psikolog klinis berizin (SIPP) dengan pendekatan ramah nilai Islam.",
    contact:
      "Cari psikolog klinis terverifikasi melalui direktori HIMPSI / Ikatan Psikolog Klinis (IPK) Indonesia",
    availability: "Sesuai jadwal praktik masing-masing profesional",
    last_verified: "2026-12-02",
  },
  {
    id: "hotline-darurat",
    name: "Layanan Darurat & Krisis Kesehatan Jiwa",
    category: "Hotline Darurat",
    description:
      "Gunakan layanan ini apabila kamu atau orang terdekat berada dalam kondisi darurat atau berisiko menyakiti diri.",
    contact:
      "Emergency 112 / Layanan Kesehatan 119 (ext. 8 bila tersedia) atau segera menuju IGD Rumah Sakit terdekat",
    availability: "24 Jam",
    last_verified: "2026-12-02 (Pastikan verifikasi berkala)",
  },
];

export const FALLBACK_TADABBUR_NOTE =
  "Mode fallback aktif karena backend API tidak terjangkau. Sakinah-AI tetap tidak mengarang kutipan.";

export const INITIAL_TADABBUR_SAMPLES: TadabburItem[] = [
  {
    id: "qs-al-insyirah-5-6",
    type: "quran",
    title: "QS. Al-Insyirah: 5–6",
    arabic_text: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    translation_id:
      "Maka sesungguhnya bersama kesulitan ada kemudahan. Sesungguhnya bersama kesulitan ada kemudahan.",
    emotion_tags: ["cemas", "kewalahan", "lelah", "stres", "sedih"],
    reflection_note:
      "Kesulitan tidak pernah berdiri sendirian; Allah menyertakan jalan keluar dan kelapangan bersama ujian tersebut.",
    source_metadata: {
      reference: "Al-Qur'an Surah Al-Insyirah [94]: 5–6",
      authenticity: "Al-Qur'an",
      verification_status: "draft_kurasi_perlu_review_ahli",
      verified_by: "Keira Arina Khalisha (Islamic Content & RAG)",
    },
  },
  {
    id: "qs-ar-rad-28",
    type: "quran",
    title: "QS. Ar-Ra'd: 28",
    arabic_text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    translation_id: "Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.",
    emotion_tags: ["gelisah", "cemas", "takut", "overthinking", "tenang"],
    reflection_note:
      "Mengingat Allah (dzikir) menjadi jangkar ketenangan batin ketika pikiran terasa ramai dan tidak menentu.",
    source_metadata: {
      reference: "Al-Qur'an Surah Ar-Ra'd [13]: 28",
      authenticity: "Al-Qur'an",
      verification_status: "draft_kurasi_perlu_review_ahli",
      verified_by: "Keira Arina Khalisha (Islamic Content & RAG)",
    },
  },
];
