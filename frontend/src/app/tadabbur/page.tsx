"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { TadabburChatBox } from "@/components/TadabburChatBox";

function TadabburPageInner() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-2.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-white/60 px-3.5 py-1 text-xs font-medium text-[#1E2D2A]">
          <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" strokeWidth={1.6} />
          <span>Tadabbur AI · RAG Al-Qur&apos;an &amp; Hadis</span>
        </div>
        <h1 className="font-display text-2xl font-semibold text-[#1E2D2A] sm:text-4xl">
          Tanya &amp; Curhat Berbasis Al-Qur&apos;an dan Hadis
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4A5D58]">
          Ceritakan apa yang sedang kamu keluhkan. Sakinah-AI akan memberi saran
          reflektif yang lembut dengan rujukan nyata dari korpus RAG terkurasi
          (EQuran.id &amp; hadith-api).
        </p>
      </div>

      <TadabburChatBox initialQuery={initialQuery} />
    </div>
  );
}

export default function TadabburPage() {
  return (
    <Suspense
      fallback={
        <div className="glass-panel mx-auto max-w-4xl rounded-3xl py-14 text-center text-sm text-[#4A5D58]">
          Memuat ruang Tadabbur AI...
        </div>
      }
    >
      <TadabburPageInner />
    </Suspense>
  );
}
