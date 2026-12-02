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
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
          <HeartHandshake className="h-3.5 w-3.5" />
          Direktori Bantuan Profesional & Darurat
        </div>
        <h1 className="font-display text-3xl font-bold text-sakinah-ink">
          Dukungan Manusia & Layanan Terverifikasi
        </h1>
        <p className="max-w-2xl text-sm text-sakinah-muted">
          Sesuai prinsip <em>Tawazun</em>, mencari pertolongan konselor,
          psikolog, atau tenaga kesehatan adalah bentuk ikhtiar yang bijak dan
          aman.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {resources.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-sakinah-sage bg-white p-6 shadow-sm"
          >
            <div>
              <span className="rounded-md bg-sakinah-forest/10 px-2.5 py-1 text-xs font-semibold text-sakinah-forest">
                {item.category}
              </span>
              <h2 className="mt-3 font-display text-xl font-semibold text-sakinah-ink">
                {item.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-sakinah-muted">
                {item.description}
              </p>
            </div>

            <div className="mt-5 space-y-2 border-t border-sakinah-sage/70 pt-4 text-xs">
              <p className="flex items-start gap-2 text-sakinah-ink font-medium">
                <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sakinah-forest" />
                <span>{item.contact}</span>
              </p>
              <p className="text-sakinah-muted">
                Jam layanan: {item.availability}
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-sakinah-muted">
                <CalendarCheck className="h-3.5 w-3.5" />
                Terakhir diperiksa: {item.last_verified}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
