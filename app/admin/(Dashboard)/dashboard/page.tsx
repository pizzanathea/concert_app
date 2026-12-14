"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Ticket,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import BrandText from "@/app/components/ui/BrandText";
import {
  AdminApiError,
  fetchAdminDashboard,
  fetchAdminEventAvailability,
  fetchAllAdminEvents,
  fetchAdminPaymentProofUrl,
  fetchAdminPayments,
  getAdminToken,
  verifyAdminPayment,
  type AdminCategoryAvailability,
  type AdminEvent,
  type AdminPayment,
  type DashboardSummary,
} from "@/lib/admin-api";

export default function DashboardPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [activeEventId, setActiveEventId] = useState<number | null>(null);
  const [availability, setAvailability] = useState<AdminCategoryAvailability[]>([]);
  const [queue, setQueue] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("Bukti transfer tidak valid");
  const [verifying, setVerifying] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const loadAvailabilityFor = useCallback(async (eventId: number) => {
    try {
      const avail = await fetchAdminEventAvailability(eventId);
      setAvailability(avail);
    } catch {
      setAvailability([]);
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [dashData, pendingPayments, allEvents] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminPayments("pending_verification"),
        fetchAllAdminEvents(),
      ]);
      setSummary(dashData);
      setQueue(pendingPayments);
      setEvents(allEvents);
      const preferred =
        allEvents.find((ev) => ev.status === "published") ?? allEvents[0] ?? null;
      const targetId = preferred?.id ?? null;
      setActiveEventId(targetId);
      if (targetId !== null) {
        await loadAvailabilityFor(targetId);
      } else {
        setAvailability([]);
      }
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setLoadError(err instanceof AdminApiError ? err.message : "Gagal memuat data dashboard.");
    } finally {
      setLoading(false);
    }
  }, [loadAvailabilityFor, router]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    return () => {
      if (proofUrl) URL.revokeObjectURL(proofUrl);
    };
  }, [proofUrl]);

  const activeEvent = useMemo(
    () => events.find((ev) => ev.id === activeEventId) ?? null,
    [events, activeEventId]
  );

  const handleSelectActiveEvent = async (eventId: number) => {
    setActiveEventId(eventId);
    await loadAvailabilityFor(eventId);
  };

  const openInspectModal = async (payment: AdminPayment) => {
    setSelectedPayment(payment);
    setProofUrl(null);
    setRejectReason("Bukti transfer tidak valid");
    try {
      const url = await fetchAdminPaymentProofUrl(payment.id);
      setProofUrl(url);
    } catch {
      setProofUrl(null);
    }
  };

  const handleApprove = async (paymentId: number) => {
    setVerifying(true);
    try {
      await verifyAdminPayment(paymentId, "approve");
      setSelectedPayment(null);
      showToast("Pembayaran diverifikasi. Tiket digital berhasil diterbitkan.");
      await loadDashboardData();
    } catch (err) {
      showToast(err instanceof AdminApiError ? err.message : "Gagal memverifikasi pembayaran.");
    } finally {
      setVerifying(false);
    }
  };

  const handleReject = async (paymentId: number) => {
    setVerifying(true);
    try {
      await verifyAdminPayment(paymentId, "reject", rejectReason.trim() || "Bukti transfer ditolak");
      setSelectedPayment(null);
      showToast("Pembayaran ditolak. Alasan penolakan telah dicatat.");
      await loadDashboardData();
    } catch (err) {
      showToast(err instanceof AdminApiError ? err.message : "Gagal menolak pembayaran.");
    } finally {
      setVerifying(false);
    }
  };

  const formatRupiah = (num: number | string) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(num) || 0);

  const totalQuota = useMemo(
    () => availability.reduce((acc, row) => acc + row.quota, 0),
    [availability]
  );
  const totalSoldInEvent = useMemo(
    () => availability.reduce((acc, row) => acc + row.sold, 0),
    [availability]
  );
  const quotaPct =
    totalQuota > 0 ? Math.min(100, Math.round((totalSoldInEvent / totalQuota) * 100)) : 0;

  const chartData = useMemo(
    () =>
      (summary?.per_event ?? []).map((item) => ({
        name: item.title.length > 18 ? `${item.title.slice(0, 18)}…` : item.title,
        fullTitle: item.title,
        revenue: Number(item.revenue) || 0,
        tickets: item.tickets_sold,
        orders: item.total_orders,
      })),
    [summary]
  );

  return (
    <div className="space-y-7 px-6 py-8 text-neutral-900 md:px-8">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-[#0B0B0B] px-5 py-3.5 text-sm text-white shadow-2xl">
          <CheckCircle2 size={18} className="shrink-0 text-amber-400" />
          <span className="font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Obsidian Editorial Hero Strip */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_18px_45px_rgba(11,11,11,0.18)] md:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.26em] text-amber-400">
              <span className="h-px w-6 bg-amber-400" />
              Pusat Kontrol Festival · Z FEST
            </span>
            <h1 className="mt-2.5 text-2xl font-black tracking-tight text-white md:text-4xl">
              Ringkasan Penjualan &amp; Operasional
            </h1>
            <p className="mt-1.5 max-w-xl text-xs leading-5 text-white/55 md:text-sm">
              Pantau pendapatan live, kuota kategori, antrean verifikasi manual, dan validasi pintu masuk dalam satu layar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/checkin"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#0B0B0B] transition-all hover:bg-amber-300"
            >
              <QrCode size={15} />
              Check-In QR
            </Link>
            <Link
              href="/admin/event"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:border-amber-400/50 hover:text-amber-300"
            >
              Kelola Konser
              <ArrowRight size={14} />
            </Link>
            <button
              onClick={() => void loadDashboardData()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-white/80 transition-colors hover:bg-white/10"
              title="Refresh data"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
          {loadError}
        </div>
      )}

      {/* 4 Upgraded KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[0_8px_24px_rgba(10,5,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Tiket Terjual
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Ticket size={17} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-black tracking-tight text-neutral-950">
            {loading ? "..." : (summary?.tickets_sold ?? 0).toLocaleString("id-ID")}
          </strong>
          <span className="mt-1 block text-[11px] text-neutral-400">E-Ticket terbit &amp; lunas</span>
        </div>

        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[0_8px_24px_rgba(10,5,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Total Pendapatan
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <TrendingUp size={17} />
            </span>
          </div>
          <strong className="mt-3 block text-2xl font-black tracking-tight text-emerald-700">
            {loading ? "..." : formatRupiah(summary?.total_revenue ?? "0")}
          </strong>
          <span className="mt-1 block text-[11px] text-neutral-400">
            {summary?.successful_payments ?? 0} transaksi berhasil
          </span>
        </div>

        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-[0_8px_24px_rgba(10,5,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Total Pesanan
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700">
              <Receipt size={17} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-black tracking-tight text-neutral-950">
            {loading ? "..." : (summary?.total_orders ?? 0).toLocaleString("id-ID")}
          </strong>
          <span className="mt-1 block text-[11px] text-neutral-400">
            {summary?.pending_orders ?? 0} sedang pending
          </span>
        </div>

        <div className="rounded-2xl border border-amber-300/60 bg-gradient-to-br from-amber-50 to-white p-5 shadow-[0_8px_24px_rgba(245,158,11,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Perlu Verifikasi
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-[#0B0B0B]">
              <Clock size={17} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-black tracking-tight text-amber-700">
            {loading ? "..." : (summary?.pending_verification_payments ?? 0).toLocaleString("id-ID")}
          </strong>
          <span className="mt-1 block text-[11px] text-amber-800/70">Antrean bukti manual</span>
        </div>
      </div>

      {/* Live Recharts Analytics */}
      <section className="rounded-3xl border border-black/5 bg-white p-6 shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B0B0B] text-amber-400">
              <BarChart3 size={17} />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-neutral-950">
                Pendapatan per Konser (Live)
              </h2>
              <p className="text-xs text-neutral-500">
                Perbandingan omzet transaksi lunas antar event Z FEST
              </p>
            </div>
          </div>
          <Link
            href="/admin/pesanan"
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
          >
            Lihat laporan &amp; Export CSV
            <ArrowRight size={13} />
          </Link>
        </div>

        {chartData.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/70 py-10 text-center text-xs text-neutral-500">
            {loading ? "Memuat grafik pendapatan..." : "Belum ada data pendapatan per konser."}
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ece7de" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#525252", fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#737373", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    Number(v) >= 1_000_000
                      ? `${(Number(v) / 1_000_000).toFixed(1)}jt`
                      : `${Math.round(Number(v) / 1000)}rb`
                  }
                />
                <Tooltip
                  cursor={{ fill: "rgba(251, 191, 36, 0.1)" }}
                  contentStyle={{
                    borderRadius: 14,
                    border: "1px solid #e5e5e5",
                    backgroundColor: "#0B0B0B",
                    color: "#FFFFFF",
                    fontSize: 12,
                  }}
                  formatter={(value) => [formatRupiah(Number(value ?? 0)), "Pendapatan"]}
                />
                <Bar dataKey="revenue" fill="#F59E0B" radius={[10, 10, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1.6fr_1fr]">
        <section className="space-y-7">
          {/* Quota Table */}
          <div className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
            <div className="flex flex-col justify-between gap-3 border-b border-neutral-100 px-6 py-4 sm:flex-row sm:items-center">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Inventori Tiket
                </span>
                <h2 className="text-base font-extrabold text-neutral-950">
                  Kuota &amp; Ketersediaan Kategori
                </h2>
              </div>
              {events.length > 0 && (
                <select
                  value={activeEventId ?? ""}
                  onChange={(e) => void handleSelectActiveEvent(Number(e.target.value))}
                  className="rounded-xl border border-neutral-200 bg-[#f6f4ef] px-3 py-1.5 text-xs font-bold text-neutral-900 outline-none focus:border-amber-500"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 bg-[#faf8f4] text-[10px] uppercase tracking-wider text-neutral-500">
                    <th className="px-6 py-3.5 font-bold">Kategori</th>
                    <th className="px-4 py-3.5 text-right font-bold">Kuota</th>
                    <th className="px-4 py-3.5 text-right font-bold">Dipesan</th>
                    <th className="px-4 py-3.5 text-right font-bold">Lunas</th>
                    <th className="px-4 py-3.5 text-right font-bold">Tersisa</th>
                    <th className="px-6 py-3.5 text-left font-bold">Terjual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {availability.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-xs text-neutral-500">
                        {loading ? "Memuat data kuota..." : "Belum ada kategori tiket untuk konser ini."}
                      </td>
                    </tr>
                  ) : (
                    availability.map((row) => {
                      const pct =
                        row.quota > 0 ? Math.min(100, Math.round((row.sold / row.quota) * 100)) : 0;
                      return (
                        <tr key={row.category_id} className="transition-colors hover:bg-[#faf8f4]">
                          <th className="px-6 py-4 font-bold text-neutral-900">{row.name}</th>
                          <td className="px-4 py-4 text-right font-mono text-xs text-neutral-600">
                            {row.quota.toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs font-semibold text-amber-600">
                            {row.reserved}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs font-bold text-emerald-600">
                            {row.sold.toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs text-neutral-500">
                            {row.available.toLocaleString("id-ID")}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-16 overflow-hidden rounded-full bg-neutral-200">
                                <div
                                  className="h-full rounded-full bg-amber-500 transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-bold text-neutral-700">
                                {pct}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Manual Verification Queue */}
          <div className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Verifikasi Manual
                </span>
                <h2 className="text-base font-extrabold text-neutral-950">
                  Antrean Bukti Pembayaran
                </h2>
              </div>
              <Link
                href="/admin/pesanan"
                className="text-xs font-bold text-amber-700 hover:underline"
              >
                Lihat semua pesanan →
              </Link>
            </div>

            <div className="divide-y divide-neutral-100 px-6">
              {queue.length === 0 ? (
                <div className="py-10 text-center text-xs text-neutral-500">
                  {loading
                    ? "Memuat antrean..."
                    : "Semua bersih! Tidak ada pembayaran manual yang menunggu verifikasi."}
                </div>
              ) : (
                queue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <strong className="block text-sm font-bold text-neutral-900">
                        {item.order?.customer.name || `Customer #${item.order_id}`}
                      </strong>
                      <small className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                        <Clock size={12} className="text-amber-600" />
                        <span className="font-mono">{item.order?.order_code ?? `ORD-${item.order_id}`}</span>
                        <span>·</span>
                        <span className="uppercase">{item.method}</span>
                      </small>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <span className="font-mono text-sm font-black text-neutral-900">
                        {formatRupiah(item.amount)}
                      </span>
                      <button
                        onClick={() => void openInspectModal(item)}
                        className="rounded-xl bg-[#0B0B0B] px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-400 transition-colors hover:bg-amber-400 hover:text-[#0B0B0B]"
                      >
                        Periksa
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Right Summary Sidebar */}
        <aside className="space-y-5">
          <div className="relative overflow-hidden rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.16)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-12 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl"
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
              Konser Terpilih
            </span>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white">
              {activeEvent?.title ?? "Belum ada konser"}
            </h2>
            <p className="mt-1 text-xs text-white/55">
              {activeEvent?.location ?? "Pilih konser di sebelah"}
            </p>

            <strong className="my-5 block text-5xl font-black tracking-tight text-amber-400">
              {totalSoldInEvent.toLocaleString("id-ID")}
            </strong>
            <p className="text-xs text-white/65">
              tiket telah lunas dari{" "}
              <span className="font-bold text-white">{totalQuota.toLocaleString("id-ID")}</span>{" "}
              total kuota
            </p>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs font-medium text-white/60">
                <span>Progres kuota</span>
                <span className="font-mono font-bold text-amber-400">{quotaPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-amber-300/60 bg-white p-5 shadow-[0_8px_24px_rgba(10,5,0,0.04)]">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <AlertCircle size={18} />
              </div>
              <div>
                <strong className="block text-sm font-extrabold text-neutral-900">
                  Status Penjualan Konser
                </strong>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Status konser saat ini:{" "}
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-900">
                    {activeEvent?.sales_status ?? "-"}
                  </span>
                  . Ubah status buka/tutup penjualan di menu Kelola Konser.
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/admin/kategori-tiket"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3.5 text-xs font-black uppercase tracking-wider text-[#0B0B0B] shadow-sm transition-all hover:bg-amber-300"
          >
            Kelola Kategori &amp; Kuota
            <ArrowRight size={15} />
          </Link>

          <div className="rounded-2xl border border-black/5 bg-white px-5 py-3.5 text-center text-[11px] text-neutral-500">
            Powered by <BrandText text="Z FEST" /> Express + MySQL + Midtrans
          </div>
        </aside>
      </div>

      {/* Inspect Payment Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-black/10 bg-white p-6 shadow-2xl md:p-8">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-100 pb-4">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Verifikasi Pembayaran
                </span>
                <h3 className="text-lg font-black text-neutral-950">
                  Pesanan {selectedPayment.order?.order_code ?? `#${selectedPayment.order_id}`}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="rounded-xl p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-xl font-black text-neutral-950">
                  {selectedPayment.order?.customer.name || "Pelanggan"}
                </h4>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {selectedPayment.order?.customer.email ?? ""}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#0B0B0B] p-4 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                  Total Tagihan
                </span>
                <strong className="font-mono text-lg font-black text-amber-400">
                  {formatRupiah(selectedPayment.amount)}
                </strong>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Bukti Pembayaran
                </span>
                <div className="rounded-2xl border border-neutral-200 bg-[#f6f4ef] p-4 text-xs text-neutral-800">
                  {proofUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={proofUrl}
                      alt="Bukti pembayaran"
                      className="max-h-56 w-full rounded-xl object-contain"
                    />
                  ) : (
                    <div className="flex items-center gap-2 py-4 text-neutral-500">
                      <ShieldCheck size={16} />
                      <span>Bukti gambar tidak tersedia atau gagal dimuat.</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">
                  Alasan penolakan (jika ditolak)
                </label>
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-xs text-neutral-900 outline-none focus:border-amber-500"
                />
              </div>

              <div className="mt-6 flex gap-3 pt-2">
                <button
                  disabled={verifying}
                  onClick={() => void handleReject(selectedPayment.id)}
                  className="flex-1 rounded-xl border border-red-300 bg-red-50 py-3 text-xs font-bold text-red-700 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-50"
                >
                  Tolak Pembayaran
                </button>
                <button
                  disabled={verifying}
                  onClick={() => void handleApprove(selectedPayment.id)}
                  className="flex-1 rounded-xl bg-amber-400 py-3 text-xs font-black text-[#0B0B0B] transition-colors hover:bg-amber-300 disabled:opacity-50"
                >
                  {verifying ? "Memproses..." : "Verifikasi & Terbitkan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
