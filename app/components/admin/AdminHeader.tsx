"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut } from "lucide-react";
import { clearAdminSession, getAdminUser } from "@/lib/admin-api";

const navItems = [
  { label: "Ringkasan", href: "/admin/dashboard" },
  { label: "Konser", href: "/admin/event" },
  { label: "Kategori Tiket", href: "/admin/kategori-tiket" },
  { label: "Artis", href: "/admin/Artis" },
  { label: "Pesanan", href: "/admin/pesanan" },
  { label: "Check-In QR", href: "/admin/checkin" },
];

export default function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState("");
  const [adminName, setAdminName] = useState("Admin Panitia");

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
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0B0B]/95 text-white shadow-[0_8px_30px_rgba(0,0,0,0.22)] backdrop-blur-md">
      {/* Top Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5 md:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-2.5 text-xl font-black tracking-tight text-white transition-opacity hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-sm font-black text-[#0B0B0B]">
              Z
            </span>
            <span>
              Z<span className="text-amber-400">FEST</span>
            </span>
            <span className="rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
              Admin
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {currentDate ? (
            <span className="hidden text-white/45 lg:inline-block">{currentDate}</span>
          ) : null}

          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-white/80 transition-colors hover:border-amber-400/50 hover:text-amber-300 sm:inline-flex"
          >
            <ExternalLink size={12} />
            Lihat Web
          </Link>

          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-white/90">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="max-w-[140px] truncate font-semibold">{adminName}</span>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-semibold text-red-300 transition-colors hover:bg-red-500 hover:text-white"
            title="Logout"
          >
            <LogOut size={12} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <nav className="flex gap-1 overflow-x-auto py-1.5" aria-label="Pengelolaan">
            {navItems.map(({ label, href }, i) => {
              const active =
                pathname === href || pathname?.toLowerCase() === href.toLowerCase();
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold tracking-wide transition-all ${
                    active
                      ? "bg-amber-400 text-[#0B0B0B] shadow-sm"
                      : "text-white/60 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-[#0B0B0B]/70" : "text-amber-400/60 group-hover:text-amber-300"
                    }`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
