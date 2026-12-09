"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, AlertCircle, X, ShieldCheck } from "lucide-react";
import BrandText from "@/app/components/ui/BrandText";
import {
  AdminApiError,
  fetchAdminDashboard,
  fetchAdminEventAvailability,
  fetchAdminEvents,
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
  const [activeEvent, setActiveEvent] = useState<AdminEvent | null>(null);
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

  const loadDashboardData = useCallback(async () => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [dashData, pendingPayments, events] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminPayments("pending_verification"),
        fetchAdminEvents(),
      ]);
      setSummary(dashData);
      setQueue(pendingPayments);
      const firstEvent = events[0] ?? null;
      setActiveEvent(firstEvent);
      if (firstEvent) {
        const avail = await fetchAdminEventAvailability(firstEvent.id);
        setAvailability(avail);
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
  }, [router]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    return () => {
      if (proofUrl) URL.revokeObjectURL(proofUrl);
    };
  }, [proofUrl]);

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
  const quotaPct = totalQuota > 0 ? Math.min(100, Math.round((totalSoldInEvent / totalQuota) * 100)) : 0;

  return (
    <div className="space-y-8 bg-white px-6 py-8 text-neutral-900 md:px-8">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-5 py-3.5 text-sm text-neutral-800 shadow-xl backdrop-blur-md transition-all">
          <CheckCircle2 size={18} className="shrink-0 text-amber-500" />
          <span className="font-semibold">{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
            Pusat festival / Dashboard Admin
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-neutral-900 md:text-4xl">
            Ringkasan Penjualan &amp; Verifikasi.
          </h1>
        </div>
        <Link
          href="/admin/event"
          className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-800 shadow-sm transition-all hover:border-neutral-300 hover:bg-neutral-50"
        >
          Kelola festival
          <ArrowRight size={15} className="text-amber-600" />
        </Link>
      </div>

      {loadError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Tiket Terjual</span>
          <strong className="mt-2 block text-3xl font-black text-neutral-900">
            {loading ? "..." : (summary?.tickets_sold ?? 0).toLocaleString("id-ID")}
          </strong>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Total Pendapatan</span>
          <strong className="mt-2 block text-2xl font-black text-emerald-600">
            {loading ? "..." : formatRupiah(summary?.total_revenue ?? "0")}
          </strong>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Total Pesanan</span>
          <strong className="mt-2 block text-3xl font-black text-neutral-900">
            {loading ? "..." : (summary?.total_orders ?? 0).toLocaleString("id-ID")}
          </strong>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Menunggu Verifikasi</span>
          <strong className="mt-2 block text-3xl font-black text-amber-600">
            {loading ? "..." : (summary?.pending_verification_payments ?? 0).toLocaleString("id-ID")}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section className="space-y-8">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Kuota &amp; Ketersediaan Kategori {activeEvent ? `(${activeEvent.title})` : ""}
              </span>
              <span className="text-xs font-medium text-neutral-400">
                <BrandText text="Z FEST" />
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase tracking-wider text-neutral-600">
                    <th className="px-5 py-4 font-bold">Kategori</th>
                    <th className="px-5 py-4 text-right font-bold">Kuota</th>
                    <th className="px-5 py-4 text-right font-bold">Dipesan</th>
                    <th className="px-5 py-4 text-right font-bold">Lunas</th>
                    <th className="px-5 py-4 text-right font-bold">Tersisa</th>
                    <th className="px-5 py-4 text-left font-bold">Terjual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {availability.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-sm text-neutral-500">
                        {loading ? "Memuat data kuota..." : "Belum ada kategori tiket untuk konser aktif."}
                      </td>
                    </tr>
                  ) : (
                    availability.map((row) => {
                      const pct = row.quota > 0 ? Math.min(100, Math.round((row.sold / row.quota) * 100)) : 0;
                      return (
                        <tr key={row.category_id} className="text-neutral-800 transition-colors hover:bg-neutral-50/70">
                          <th className="px-5 py-4 font-bold text-neutral-900">{row.name}</th>
                          <td className="px-5 py-4 text-right font-mono text-neutral-600">
                            {row.quota.toLocaleString("id-ID")}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-semibold text-amber-600">
                            {row.reserved}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-emerald-600">
                            {row.sold.toLocaleString("id-ID")}
                          </td>
                          <td className="px-5 py-4 text-right font-mono text-neutral-500">
                            {row.available.toLocaleString("id-ID")}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-neutral-200">
                                <div
                                  className="h-full bg-amber-500 transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-semibold text-neutral-600">{pct}%</span>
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

          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 className="text-lg font-bold text-neutral-900">Antrean verifikasi pembayaran</h2>
              <Link
                href="/admin/pesanan"
                className="text-xs font-semibold text-amber-600 underline decoration-amber-500/40 underline-offset-4 transition-colors hover:text-amber-700"
              >
                Lihat semua
              </Link>
            </div>

            <div className="divide-y divide-neutral-100 rounded-2xl border border-neutral-200 bg-white px-5 shadow-sm">
              {queue.length === 0 ? (
                <div className="py-8 text-center text-sm text-neutral-500">
                  {loading ? "Memuat antrean..." : "Tidak ada pembayaran yang menunggu verifikasi."}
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
                      <small className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
                        <Clock size={12} />
                        {item.order?.order_code ?? `ORD-${item.order_id}`} · {item.method.toUpperCase()}
                      </small>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <span className="font-mono text-sm font-bold text-neutral-900">
                        {formatRupiah(item.amount)}
                      </span>
                      <button
                        onClick={() => void openInspectModal(item)}
                        className="rounded-xl border border-neutral-800 bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-neutral-900 shadow-sm transition-all hover:bg-neutral-900 hover:text-white"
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

        <aside className="space-y-6">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
              Rilis aktif
            </span>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
              {activeEvent?.title ?? "Belum ada konser aktif"}
            </h2>
            <strong className="my-5 block text-5xl font-black tracking-tight text-neutral-900">
              {totalSoldInEvent.toLocaleString("id-ID")}
            </strong>
            <p className="text-sm text-neutral-600">
              tiket telah lunas dari {totalQuota.toLocaleString("id-ID")} total kuota
            </p>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs font-medium text-neutral-600">
                <span>Progres kuota</span>
                <span className="font-mono font-bold text-amber-600">{quotaPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-l-4 border-neutral-200 border-l-amber-500 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
              <div>
                <strong className="block text-sm font-bold text-neutral-900">
                  Status Penjualan Konser
                </strong>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Status penjualan konser aktif saat ini:{" "}
                  <span className="font-bold uppercase text-neutral-900">
                    {activeEvent?.sales_status ?? "-"}
                  </span>
                  . Anda dapat membuka atau menutup penjualan di menu Kelola Event.
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/admin/kategori-tiket"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3.5 text-sm font-bold text-neutral-950 shadow-sm transition-all hover:scale-[1.01] hover:bg-amber-300"
          >
            Kelola kategori &amp; kuota tiket
            <ArrowRight size={16} />
          </Link>
        </aside>
      </div>

      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-neutral-200 bg-white p-6 shadow-2xl md:p-8">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                  Verifikasi Pembayaran
                </span>
                <h3 className="text-lg font-bold text-neutral-900">
                  Pesanan {selectedPayment.order?.order_code ?? `#${selectedPayment.order_id}`}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-xl font-bold text-neutral-900">
                  {selectedPayment.order?.customer.name || "Pelanggan"}
                </h4>
                <p className="mt-0.5 text-sm text-neutral-600">
                  {selectedPayment.order?.customer.email ?? ""}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Total Tagihan
                </span>
                <strong className="text-lg font-bold text-amber-600">
                  {formatRupiah(selectedPayment.amount)}
                </strong>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Bukti Pembayaran
                </span>
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-800">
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
                <label className="mb-1 block text-xs font-semibold text-neutral-600">
                  Alasan penolakan (jika ditolak)
                </label>
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs text-neutral-900 outline-none focus:border-neutral-800"
                />
              </div>

              <div className="mt-6 flex gap-3 pt-2">
                <button
                  disabled={verifying}
                  onClick={() => void handleReject(selectedPayment.id)}
                  className="flex-1 rounded-2xl border border-red-300 bg-red-50 py-3 text-xs font-bold text-red-700 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-50"
                >
                  Tolak pembayaran
                </button>
                <button
                  disabled={verifying}
                  onClick={() => void handleApprove(selectedPayment.id)}
                  className="flex-1 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-neutral-950 transition-transform hover:scale-[1.01] hover:bg-amber-300 disabled:opacity-50"
                >
                  {verifying ? "Memproses..." : "Verifikasi & terbitkan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
