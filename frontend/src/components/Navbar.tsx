"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HeartHandshake, LogIn, LogOut, Menu, MoonStar, Sparkles, User, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "./AuthProvider";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/edukasi", label: "Edukasi Jiwa" },
  { href: "/jurnal", label: "Jurnal Refleksi AI" },
  { href: "/tadabbur", label: "Tadabbur" },
  { href: "/tracker", label: "Dzikir & Tenang" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    await logout();
    setOpen(false);
    router.push("/");
  }

  return (
    <header className="sticky top-3 z-50 mx-auto w-full max-w-6xl px-4 sm:top-4 sm:px-6">
      <div className="glass-panel rounded-2xl px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="group flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-gradient-to-br from-[#2C6E58]/15 via-white/60 to-[#C5A059]/20 text-[#2C6E58] shadow-sm transition group-hover:scale-105">
              <MoonStar className="h-5 w-5 text-[#2C6E58]" strokeWidth={1.6} />
            </span>
            <div>
              <p className="font-display text-lg font-semibold leading-tight tracking-tight text-[#1E2D2A]">
                Sakinah<span className="text-[#2C6E58]">-AI</span>
              </p>
              <p className="text-[11px] font-medium text-[#4A5D58]">
                Pendamping Jiwa &amp; Refleksi Islami
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-xl px-3 py-2 text-[13px] transition xl:px-3.5 xl:text-sm ${
                    active
                      ? "border border-white/75 bg-white/65 font-semibold text-[#1E2D2A] shadow-sm"
                      : "text-[#4A5D58] hover:bg-white/45 hover:text-[#1E2D2A]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/bantuan"
              title="Direktori Bantuan Profesional"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                pathname === "/bantuan"
                  ? "border-[#C5A059]/60 bg-[#C5A059]/15 text-[#1E2D2A]"
                  : "border-white/60 bg-white/40 text-[#4A5D58] hover:bg-white/65 hover:text-[#1E2D2A]"
              }`}
            >
              <HeartHandshake className="h-4 w-4 text-[#C5A059]" strokeWidth={1.6} />
              <span>Bantuan</span>
            </Link>
            {user ? (
              <>
                <Link
                  href="/akun"
                  title="Profil & Privasi Akun"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    pathname === "/akun"
                      ? "border-[#2C6E58]/45 bg-[#2C6E58]/10 text-[#2C6E58]"
                      : "border-white/60 bg-white/50 text-[#1E2D2A] hover:bg-white/75"
                  }`}
                >
                  <User className="h-3.5 w-3.5 text-[#2C6E58]" strokeWidth={1.7} />
                  <span className="max-w-[96px] truncate">{user.display_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar dari akun"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/60 bg-white/40 px-2.5 py-2 text-xs font-medium text-[#4A5D58] transition hover:bg-white/70 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </>
            ) : (
              <Link
                href="/masuk"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  pathname === "/masuk" || pathname === "/daftar"
                    ? "border-[#2C6E58]/45 bg-[#2C6E58]/10 text-[#2C6E58]"
                    : "border-white/65 bg-white/55 text-[#1E2D2A] hover:bg-white/80"
                }`}
              >
                <LogIn className="h-3.5 w-3.5 text-[#2C6E58]" strokeWidth={1.7} />
                <span>Masuk</span>
              </Link>
            )}
            <Link
              href="/tadabbur"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-transparent bg-[#2C6E58] px-3 py-2 text-xs font-semibold text-[#F9F6F0] shadow-emerald-glow transition hover:bg-[#215443]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E8D5B5]" strokeWidth={1.7} />
              <span>Mulai Refleksi</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="rounded-xl border border-white/60 bg-white/50 p-2 text-[#1E2D2A] transition hover:bg-white/75 lg:hidden"
          >
            {open ? (
              <X className="h-5 w-5" strokeWidth={1.6} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.6} />
            )}
          </button>
        </div>

        {open && (
          <div className="mt-3 border-t border-white/60 pt-3 lg:hidden">
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-3.5 py-2.5 text-sm transition ${
                      active
                        ? "border border-white/70 bg-white/65 font-semibold text-[#1E2D2A]"
                        : "text-[#4A5D58] hover:bg-white/45 hover:text-[#1E2D2A]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/bantuan"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm text-[#4A5D58] hover:bg-white/45 hover:text-[#1E2D2A]"
              >
                <HeartHandshake
                  className="h-4 w-4 text-[#C5A059]"
                  strokeWidth={1.6}
                />
                <span>Direktori Bantuan Profesional</span>
              </Link>
              {user ? (
                <>
                  <Link
                    href="/akun"
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1E2D2A] hover:bg-white/45"
                  >
                    <User className="h-4 w-4 text-[#2C6E58]" strokeWidth={1.6} />
                    <span>Akun: {user.display_name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm text-rose-700 hover:bg-rose-50/70"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.6} />
                    <span>Keluar</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/masuk"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#2C6E58] hover:bg-white/45"
                >
                  <LogIn className="h-4 w-4" strokeWidth={1.6} />
                  <span>Masuk / Daftar Akun</span>
                </Link>
              )}
              <Link
                href="/tadabbur"
                onClick={() => setOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#2C6E58] px-4 py-2.5 text-sm font-semibold text-[#F9F6F0] shadow-emerald-glow"
              >
                <Sparkles className="h-4 w-4 text-[#E8D5B5]" strokeWidth={1.6} />
                <span>Mulai Refleksi AI</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
