"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartHandshake, Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/edukasi", label: "Edukasi" },
  { href: "/jurnal", label: "Jurnal Muhasabah" },
  { href: "/tadabbur", label: "Tadabbur" },
  { href: "/tracker", label: "Sakinah Tracker" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-sakinah-sage bg-sakinah-forest text-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sakinah-gold/20 text-sakinah-gold font-display text-lg font-bold border border-sakinah-gold/40">
            S
          </span>
          <div>
            <p className="font-display text-lg font-semibold leading-tight tracking-tight">
              Sakinah-AI
            </p>
            <p className="text-[11px] text-emerald-200/80">
              Islamic Mental Wellness Assistant
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? "bg-white/15 font-medium text-white"
                    : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/bantuan"
            className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-sakinah-gold px-3.5 py-2 text-sm font-semibold text-sakinah-forestDark transition hover:bg-amber-400"
          >
            <HeartHandshake className="h-4 w-4" />
            Butuh Bantuan?
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="rounded-lg p-2 text-emerald-100 hover:bg-white/10 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-sakinah-forestDark px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm ${
                    active
                      ? "bg-white/15 font-medium text-white"
                      : "text-emerald-100/85 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/bantuan"
              onClick={() => setOpen(false)}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-sakinah-gold px-3.5 py-2.5 text-sm font-semibold text-sakinah-forestDark"
            >
              <HeartHandshake className="h-4 w-4" />
              Butuh Bantuan Sekarang?
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
