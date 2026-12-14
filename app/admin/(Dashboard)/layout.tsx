import AdminHeader from "@/app/components/admin/AdminHeader";
import Link from "next/link";
import BrandText from "@/app/components/ui/BrandText";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f6f4ef] text-neutral-900">
      <AdminHeader />
      <main className="mx-auto w-full max-w-7xl flex-1">{children}</main>

      <footer className="mt-12 w-full border-t border-white/10 bg-[#0B0B0B] text-white/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5 text-xs md:px-8">
          <div className="flex items-center gap-4">
            <span className="text-lg font-black tracking-tight text-white">
              Z<span className="text-amber-400">FEST</span>
            </span>
            <span className="hidden sm:inline text-white/50">
              &copy; 2026 <BrandText text="Z Fest" tone="on-dark" /> · Admin Control Center
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/" className="text-white/60 transition-colors hover:text-amber-400">
              Website Publik
            </Link>
            <Link href="/info" className="font-semibold text-amber-400 transition-colors hover:underline">
              Informasi &amp; Ketentuan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
