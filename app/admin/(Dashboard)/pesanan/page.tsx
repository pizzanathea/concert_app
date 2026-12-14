"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Receipt, RefreshCw, Search } from "lucide-react";
import {
  AdminApiError,
  fetchAdminOrders,
  getAdminToken,
  type AdminOrder,
} from "@/lib/admin-api";

function orderStatusBadge(status: AdminOrder["status"]) {
  if (status === "paid") return "border-emerald-200 bg-emerald-100 text-emerald-800";
  if (status === "pending") return "border-amber-200 bg-amber-100 text-amber-800";
  return "border-red-200 bg-red-100 text-red-700";
}

function paymentStatusBadge(status?: string) {
  if (status === "verified") return "text-emerald-700";
  if (status === "pending_verification" || status === "pending") return "text-amber-700";
  if (status === "rejected") return "text-red-600";
  return "text-neutral-400";
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminOrders();
      setOrders(list);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal memuat daftar pesanan.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      paid: orders.filter((o) => o.status === "paid").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      expired: orders.filter((o) => o.status === "expired").length,
    }),
    [orders]
  );

  const filtered = useMemo(() => {
    const byStatus =
      statusFilter === "all" ? orders : orders.filter((o) => o.status === statusFilter);
    const q = query.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (o) =>
        o.order_code.toLowerCase().includes(q) ||
        (o.customer?.name ?? "").toLowerCase().includes(q) ||
        (o.customer?.email ?? "").toLowerCase().includes(q) ||
        (o.event?.title ?? "").toLowerCase().includes(q)
    );
  }, [orders, query, statusFilter]);

  const formatRupiah = (val: string) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  const formatItemSummary = (order: AdminOrder) =>
    order.items
      .map((i) => {
        const seats =
          i.seat_labels && i.seat_labels.length > 0 ? ` (${i.seat_labels.join(", ")})` : "";
        return `${i.category_name ?? "Tiket"} × ${i.quantity}${seats}`;
      })
      .join("; ");

  const handleExportCsv = () => {
    if (filtered.length === 0) return;

    const escapeCsv = (raw: string | number | null | undefined) => {
      let s = String(raw ?? "");
      if (/^[=+\-@]/.test(s)) s = `'${s}`;
      return `"${s.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Kode Pesanan",
      "Nama Pelanggan",
      "Email",
      "Konser",
      "Item & Kursi",
      "Total (IDR)",
      "Status Order",
      "Metode Pembayaran",
      "Status Pembayaran",
      "Tanggal Order",
    ];

    const rows = filtered.map((order) => [
      order.order_code,
      order.customer?.name || "-",
      order.customer?.email || "-",
      order.event?.title || "-",
      formatItemSummary(order),
      Number(order.total_amount) || 0,
      order.status,
      order.payment?.method ?? "-",
      order.payment?.status ?? "belum ada",
      order.created_at ? new Date(order.created_at).toLocaleString("id-ID") : "-",
    ]);

    const csvContent =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute("download", `laporan-pesanan-${statusFilter}-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 px-6 py-8 text-neutral-900 md:px-8">
      {/* Header Band */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Transaksi Pelanggan · {orders.length} Order
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Daftar Pesanan &amp; Laporan CSV
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            disabled={loading || filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[#0B0B0B] transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/10"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "paid", "cancelled", "expired"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase transition-colors ${
                statusFilter === st
                  ? "bg-[#0B0B0B] text-amber-400 shadow-sm"
                  : "border border-black/10 bg-white text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode order / nama / konser..."
            className="w-full rounded-2xl border border-black/10 bg-white py-2 pl-10 pr-4 text-xs text-neutral-900 shadow-sm outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-black/5 bg-white shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-[#faf8f4] text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="px-6 py-4 font-bold">Kode Pesanan</th>
                <th className="px-5 py-4 font-bold">Pelanggan</th>
                <th className="px-5 py-4 font-bold">Konser, Item &amp; Kursi</th>
                <th className="px-5 py-4 font-bold">Total</th>
                <th className="px-5 py-4 font-bold">Status Order</th>
                <th className="px-6 py-4 font-bold">Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-xs text-neutral-500">
                    Memuat daftar pesanan...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-500">
                    <Receipt className="mx-auto mb-2 text-neutral-400" size={26} />
                    <span className="text-xs">Belum ada pesanan untuk filter ini.</span>
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-[#faf8f4]">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-neutral-900">
                      {order.order_code}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-neutral-950">
                        {order.customer?.name || "-"}
                      </div>
                      <div className="text-xs text-neutral-500">
                        {order.customer?.email || "-"}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-neutral-700">
                      <div className="font-extrabold text-neutral-950">
                        {order.event?.title || "-"}
                      </div>
                      <div className="mt-0.5 text-neutral-600">{formatItemSummary(order)}</div>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs font-black text-neutral-950">
                      {formatRupiah(order.total_amount)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${orderStatusBadge(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <div
                        className={`font-extrabold uppercase ${paymentStatusBadge(
                          order.payment?.status
                        )}`}
                      >
                        {order.payment?.status ?? "belum ada"}
                      </div>
                      {order.payment?.method ? (
                        <span className="mt-1 inline-block rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-neutral-600">
                          {order.payment.method}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
