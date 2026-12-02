"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Receipt, RefreshCw } from "lucide-react";
import {
  AdminApiError,
  fetchAdminOrders,
  getAdminToken,
  type AdminOrder,
} from "@/lib/admin-api";

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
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

  const filtered = statusFilter === "all" ? orders : orders.filter((o) => o.status === statusFilter);

  const formatRupiah = (val: string) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  return (
    <div className="space-y-6 bg-white px-6 py-8 text-neutral-900 md:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
            Transaksi Pelanggan
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 md:text-3xl">
            Daftar Pesanan
          </h1>
        </div>
        <button
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "pending", "paid", "cancelled", "expired"].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase ${
              statusFilter === st
                ? "bg-neutral-900 text-white"
                : "border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase tracking-wider text-neutral-600">
              <th className="px-5 py-4 font-bold">Kode Pesanan</th>
              <th className="px-5 py-4 font-bold">Pelanggan</th>
              <th className="px-5 py-4 font-bold">Konser &amp; Item</th>
              <th className="px-5 py-4 font-bold">Total</th>
              <th className="px-5 py-4 font-bold">Status Order</th>
              <th className="px-5 py-4 font-bold">Pembayaran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-neutral-500">
                  Memuat daftar pesanan...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                  <Receipt className="mx-auto mb-2 text-neutral-400" size={24} />
                  Belum ada pesanan untuk filter ini.
                </td>
              </tr>
            ) : (
              filtered.map((order) => (
                <tr key={order.id} className="hover:bg-neutral-50/70">
                  <td className="px-5 py-4 font-mono text-xs font-bold text-neutral-900">
                    {order.order_code}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-neutral-900">{order.customer?.name || "-"}</div>
                    <div className="text-xs text-neutral-500">{order.customer?.email || "-"}</div>
                  </td>
                  <td className="px-5 py-4 text-xs text-neutral-700">
                    <div className="font-bold text-neutral-900">{order.event?.title || "-"}</div>
                    <div>
                      {order.items
                        .map((i) => `${i.category_name ?? "Tiket"} × ${i.quantity}`)
                        .join(", ")}
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-neutral-900">
                    {formatRupiah(order.total_amount)}
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full border border-neutral-200 px-2.5 py-0.5 text-xs font-bold uppercase text-neutral-800">
                      {order.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold uppercase text-amber-700">
                    {order.payment?.status ?? "belum ada"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
