"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import TicketNav from "@/app/components/Ticket/TicketNav";
import BrandText from "@/app/components/ui/BrandText";
import { adminLogin, AdminApiError } from "@/lib/admin-api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    try {
      await adminLogin(email.trim(), password);
      router.push("/admin/dashboard");
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Gagal login ke server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <TicketNav />

      <main className="flex min-h-[calc(100vh-100px)] flex-1 flex-col items-center justify-center px-6 py-12 md:py-20">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.25em] text-amber-600">
          Z FEST · Admin Panel
        </p>
        <h1 className="mb-8 text-center text-3xl font-extrabold tracking-tight text-neutral-900 md:text-4xl">
          Login to Your Account
        </h1>

        <div className="w-full max-w-[420px] rounded-2xl border border-neutral-300/80 bg-[#f2f1ee] p-8 shadow-sm md:p-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center gap-4 border-b border-neutral-400/70 py-1.5 transition-colors focus-within:border-neutral-900">
              <label
                htmlFor="email"
                className="w-20 text-xs font-semibold uppercase tracking-wider text-neutral-500"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@concert.local"
                className="flex-1 bg-transparent py-1 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none"
                autoComplete="email"
              />
            </div>

            <div className="flex items-center gap-4 border-b border-neutral-400/70 py-1.5 transition-colors focus-within:border-neutral-900">
              <label
                htmlFor="password"
                className="w-20 text-xs font-semibold uppercase tracking-wider text-neutral-500"
              >
                Password
              </label>
              <div className="relative flex-1">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent py-1 pr-8 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-800"
                  tabIndex={-1}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-6 flex w-full items-center justify-center rounded-sm border border-neutral-900 bg-transparent py-3 text-xs font-bold uppercase tracking-[0.2em] text-neutral-900 transition-all hover:bg-neutral-900 hover:text-white disabled:opacity-50"
            >
              {isSubmitting ? "MEMPROSES..." : "LOGIN"}
            </button>

            <div className="pt-1 text-center">
              <span className="text-xs text-neutral-500">
                Akses khusus panitia &amp; pengelola festival
              </span>
            </div>
          </form>
        </div>

        <p className="mt-6 text-center text-xs font-medium text-neutral-500">
          Bukan panitia?{" "}
          <Link
            href="/"
            className="font-semibold text-amber-600 transition-colors hover:text-amber-700 hover:underline"
          >
            Kembali ke Beranda
          </Link>
        </p>
      </main>

      <footer className="w-full bg-[#0a0500]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 text-xs text-white/60 lg:px-10">
          <div className="flex items-center gap-4">
            <span className="text-lg font-extrabold tracking-tight text-white">
              <span className="text-amber-400">Z</span>
              <span className="text-amber-400">FEST</span>
            </span>
            <span className="hidden sm:inline">
              &copy; 2026 <BrandText text="Z Fest" tone="on-dark" />. All Rights Reserved
            </span>
          </div>
          <Link href="/info" className="text-amber-400 transition-colors hover:underline">
            Informasi &amp; Ketentuan
          </Link>
        </div>
      </footer>
    </div>
  );
}
