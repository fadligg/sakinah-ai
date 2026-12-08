"use client";

import { useEffect, useState } from "react";
import { BookOpen, FileText, Sparkles } from "lucide-react";
import { FALLBACK_EDUCATION } from "@/data/staticContent";
import { fetchEducationArticles } from "@/lib/api";
import { EducationArticle } from "@/lib/types";

export default function EdukasiPage() {
  const [articles, setArticles] =
    useState<EducationArticle[]>(FALLBACK_EDUCATION);
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");

  useEffect(() => {
    fetchEducationArticles().then(setArticles);
  }, []);

  const categories = [
    "Semua",
    ...Array.from(new Set(articles.map((a) => a.category))),
  ];
  const filtered =
    selectedCategory === "Semua"
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  return (
    <div className="space-y-8 pb-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-white/60 px-3.5 py-1 text-xs font-medium text-[#1E2D2A]">
          <BookOpen className="h-3.5 w-3.5 text-[#C5A059]" strokeWidth={1.6} />
          <span>Edukasi Jiwa &amp; Literasi Kesehatan Mental</span>
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#1E2D2A] sm:text-4xl">
          Memahami Jiwa dengan Ilmu dan Nilai Islam
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4A5D58]">
          Artikel terkurasi untuk meluruskan stigma dan mengenalkan pendekatan{" "}
          <em>Tazkiyatun Nafs</em> serta keseimbangan ikhtiar (<em>Tawazun</em>
          ).
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                selectedCategory === cat
                  ? "bg-[#2C6E58] text-[#F9F6F0] shadow-emerald-glow"
                  : "border border-white/65 bg-white/45 text-[#4A5D58] hover:bg-white/75 hover:text-[#1E2D2A]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((article) => (
          <article
            key={article.id}
            className="glass-card-interactive flex flex-col justify-between rounded-3xl p-6 sm:p-7"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A059]/40 bg-[#C5A059]/12 px-3 py-1 text-xs font-medium text-[#1E2D2A]">
                  <Sparkles
                    className="h-3 w-3 text-[#C5A059]"
                    strokeWidth={1.6}
                  />
                  {article.category}
                </span>
              </div>

              <h2 className="mt-4 font-display text-xl font-semibold leading-snug text-[#1E2D2A]">
                {article.title}
              </h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[#4A5D58]">
                {article.summary}
              </p>

              <div className="mt-4 space-y-3 border-t border-white/60 pt-4 text-sm leading-relaxed text-[#1E2D2A]/90">
                {article.content.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="glass-subtle mt-5 rounded-2xl border border-white/65 p-4 text-xs text-[#4A5D58]">
              <p className="flex items-center gap-1.5 font-semibold text-[#2C6E58]">
                <FileText
                  className="h-3.5 w-3.5 text-[#C5A059]"
                  strokeWidth={1.6}
                />
                <span>Sumber Rujukan:</span>
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {article.references.map((ref, idx) => (
                  <li key={idx}>{ref}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
