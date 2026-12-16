"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { clearAdminSession, getAdminUser } from "@/lib/admin-api";

const navItems = [
  { label: "Ringkasan", href: "/admin/dashboard" },
  { label: "Konser", href: "/admin/event" },
  { label: "Kategori Tiket", href: "/admin/kategori-tiket" },
  { label: "Artis", href: "/admin/Artis" },
  { label: "Article", href: "/admin/articles" },
  { label: "Pesanan", href: "/admin/pesanan" },
  { label: "Check-In QR", href: "/admin/checkin" },
];

export default function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState("");
  const [adminName, setAdminName] = useState("Admin");

  useEffect(() => {
    setCurrentDate(
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date())
    );
    const user = getAdminUser();
    if (user?.name) {
      setAdminName(user.name);
    }
  }, []);

  const handleLogout = () => {
    clearAdminSession();
    router.replace("/admin/login");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0B0B] text-white">
      {/* Top editorial bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 md:px-8">
        <Link
          href="/admin/dashboard"
          className="flex items-baseline gap-2.5 transition-opacity hover:opacity-85"
        >
          <span className="text-xl font-black tracking-tight text-white">
            Z<span className="text-amber-400">FEST</span>
          </span>
          <span className="text-white/25">/</span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/60">
            Admin
          </span>
        </Link>

        <div className="flex items-center gap-4 text-xs">
          {currentDate ? (
            <>
              <span className="hidden text-white/40 lg:inline">{currentDate}</span>
              <span className="hidden h-3.5 w-px bg-white/15 lg:inline-block" />
            </>
          ) : null}

          <Link
            href="/"
            className="hidden items-center gap-1 font-medium text-white/65 transition-colors hover:text-amber-400 sm:inline-flex"
          >
            Lihat Web
            <ArrowUpRight size={13} />
          </Link>

          <span className="hidden h-3.5 w-px bg-white/15 sm:inline-block" />

          <span className="max-w-[140px] truncate font-semibold text-white">
            {adminName}
          </span>

          <span className="h-3.5 w-px bg-white/15" />

          <button
            onClick={handleLogout}
            className="border border-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75 transition-colors hover:border-red-400/70 hover:text-red-300"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Sharp underline navigation */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <nav className="flex gap-7 overflow-x-auto" aria-label="Pengelolaan">
            {navItems.map(({ label, href }, i) => {
              const active =
                pathname === href || pathname?.toLowerCase() === href.toLowerCase();
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative whitespace-nowrap py-3.5 text-xs font-semibold tracking-wide transition-colors ${
                    active ? "text-white" : "text-white/50 hover:text-white"
                  }`}
                >
                  <span
                    className={`mr-2 font-mono text-[10px] ${
                      active ? "text-amber-400" : "text-white/30 group-hover:text-amber-400/70"
                    }`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {label}
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-[2px] bg-amber-400 transition-transform duration-200 ${
                      active
                        ? "scale-x-100 opacity-100"
                        : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-60"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
