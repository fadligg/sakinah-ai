"use client";

import { useEffect, useState } from "react";
import { BookOpen, FileText } from "lucide-react";
import { FALLBACK_EDUCATION } from "@/data/staticContent";
import { fetchEducationArticles } from "@/lib/api";
import { EducationArticle } from "@/lib/types";

export default function EdukasiPage() {
  const [articles, setArticles] = useState<EducationArticle[]>(FALLBACK_EDUCATION);
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");

  useEffect(() => {
    fetchEducationArticles().then(setArticles);
  }, []);

  const categories = ["Semua", ...Array.from(new Set(articles.map((a) => a.category)))];
  const filtered =
    selectedCategory === "Semua"
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-sakinah-forest/10 px-3 py-1 text-xs font-medium text-sakinah-forest">
          <BookOpen className="h-3.5 w-3.5" />
          Edukasi Kesehatan Mental Islami
        </div>
        <h1 className="font-display text-3xl font-bold text-sakinah-ink">
          Memahami Jiwa dengan Ilmu dan Nilai Islam
        </h1>
        <p className="max-w-2xl text-sm text-sakinah-muted">
          Artikel terkurasi untuk meluruskan stigma dan mengenalkan pendekatan{" "}
          <em>Tazkiyatun Nafs</em> serta keseimbangan ikhtiar (<em>Tawazun</em>).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              selectedCategory === cat
                ? "bg-sakinah-forest text-white"
                : "border border-sakinah-sage bg-white text-sakinah-muted hover:border-sakinah-forest/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-6">
        {filtered.map((article) => (
          <article
            key={article.id}
            className="rounded-2xl border border-sakinah-sage bg-white p-6 shadow-sm"
          >
            <span className="rounded-md bg-sakinah-sand px-2.5 py-1 text-xs font-medium text-sakinah-forest">
              {article.category}
            </span>
            <h2 className="mt-3 font-display text-xl font-semibold text-sakinah-ink">
              {article.title}
            </h2>
            <p className="mt-2 text-sm font-medium text-sakinah-muted">
              {article.summary}
            </p>

            <div className="mt-4 space-y-3 border-t border-sakinah-sage/70 pt-4 text-sm leading-relaxed text-sakinah-ink/90">
              {article.content.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-5 rounded-xl bg-sakinah-cream p-3.5 text-xs text-sakinah-muted">
              <p className="flex items-center gap-1.5 font-semibold text-sakinah-forest">
                <FileText className="h-3.5 w-3.5" />
                Sumber Rujukan:
              </p>
              <ul className="mt-1 list-disc pl-5">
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
