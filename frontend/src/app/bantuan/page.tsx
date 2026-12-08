"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, HeartHandshake, PhoneCall } from "lucide-react";
import { FALLBACK_HELP_DIRECTORY } from "@/data/staticContent";
import { fetchHelpDirectory } from "@/lib/api";
import { HelpResource } from "@/lib/types";

export default function BantuanPage() {
  const [resources, setResources] = useState<HelpResource[]>(
    FALLBACK_HELP_DIRECTORY
  );

  useEffect(() => {
    fetchHelpDirectory().then(setResources);
  }, []);

  return (
    <div className="space-y-8 pb-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-[#E8D5B5]/35 px-3.5 py-1 text-xs font-semibold text-[#1E2D2A]">
          <HeartHandshake
            className="h-3.5 w-3.5 text-[#C5A059]"
            strokeWidth={1.6}
          />
          <span>Direktori Bantuan Profesional &amp; Darurat</span>
        </div>
        <h1 className="font-display text-3xl font-semibold text-[#1E2D2A] sm:text-4xl">
          Dukungan Manusia &amp; Layanan Terverifikasi
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#4A5D58]">
          Sesuai prinsip <em>Tawazun</em>, mencari pertolongan konselor,
          psikolog, atau tenaga kesehatan adalah bentuk ikhtiar yang bijak dan
          aman.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {resources.map((item) => (
          <div
            key={item.id}
            className="glass-card-interactive flex flex-col justify-between rounded-3xl p-6 sm:p-7"
          >
            <div>
              <span className="inline-block rounded-full border border-[#C5A059]/40 bg-[#C5A059]/12 px-3 py-1 text-xs font-semibold text-[#1E2D2A]">
                {item.category}
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-[#1E2D2A]">
                {item.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5D58]">
                {item.description}
              </p>
            </div>

            <div className="mt-5 space-y-2 border-t border-white/60 pt-4 text-xs">
              <p className="flex items-start gap-2 font-medium text-[#1E2D2A]">
                <PhoneCall
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2C6E58]"
                  strokeWidth={1.6}
                />
                <span>{item.contact}</span>
              </p>
              <p className="text-[#4A5D58]">
                Jam layanan: {item.availability}
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-[#4A5D58]">
                <CalendarCheck
                  className="h-3.5 w-3.5 text-[#C5A059]"
                  strokeWidth={1.6}
                />
                <span>Terakhir diperiksa: {item.last_verified}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
