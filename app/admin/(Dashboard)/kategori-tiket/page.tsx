"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Plus, Ticket, Trash2, X } from "lucide-react";
import {
  AdminApiError,
  createCategory,
  deleteCategory,
  fetchAdminEventAvailability,
  fetchAllAdminEvents,
  fetchEventCategories,
  getAdminToken,
  updateCategory,
  type AdminCategory,
  type AdminCategoryAvailability,
  type AdminEvent,
} from "@/lib/admin-api";

export default function AdminTicketCategoriesPage() {
  const router = useRouter();
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [availability, setAvailability] = useState<AdminCategoryAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quota, setQuota] = useState("100");
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadCategories = useCallback(
    async (eventId: number) => {
      try {
        const [cats, avail] = await Promise.all([
          fetchEventCategories(eventId),
          fetchAdminEventAvailability(eventId),
        ]);
        setCategories(cats);
        setAvailability(avail);
      } catch (err) {
        if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
          router.replace("/admin/login");
          return;
        }
        setError(err instanceof AdminApiError ? err.message : "Gagal memuat kategori tiket.");
      }
    },
    [router]
  );

  const loadInitial = useCallback(async () => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const evList = await fetchAllAdminEvents();
      setEvents(evList);
      const firstId = evList[0]?.id ?? null;
      setSelectedEventId(firstId);
      if (firstId !== null) {
        await loadCategories(firstId);
      }
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal memuat data konser.");
    } finally {
      setLoading(false);
    }
  }, [loadCategories, router]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const handleEventChange = async (eventId: number) => {
    setSelectedEventId(eventId);
    setError(null);
    await loadCategories(eventId);
  };

  const openCreate = () => {
    setEditing(null);
    setName("");
    setPrice("");
    setQuota("100");
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditing(cat);
    setName(cat.name);
    setPrice(cat.price);
    setQuota(String(cat.quota));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEventId === null) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        price: price.trim(),
        quota: Number(quota),
      };
      if (editing) {
        await updateCategory(editing.id, payload);
        showToast("Kategori tiket diperbarui.");
      } else {
        await createCategory(selectedEventId, payload);
        showToast("Kategori tiket ditambahkan.");
      }
      setModalOpen(false);
      await loadCategories(selectedEventId);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menyimpan kategori tiket.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    if (selectedEventId === null) return;
    if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
    setError(null);
    try {
      await deleteCategory(cat.id);
      showToast("Kategori tiket dihapus.");
      await loadCategories(selectedEventId);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menghapus kategori tiket.");
    }
  };

  const formatRupiah = (val: string) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  return (
    <div className="space-y-6 px-6 py-8 text-neutral-900 md:px-8">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl border border-amber-400/40 bg-[#0B0B0B] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl">
          <CheckCircle2 size={17} className="text-amber-400" />
          {toast}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Inventori &amp; Harga · {categories.length} Kategori
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Kelola Kategori Tiket &amp; Kuota
          </h1>
        </div>
        <button
          disabled={selectedEventId === null}
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] shadow-sm transition-colors hover:bg-amber-300 disabled:opacity-50"
        >
          <Plus size={16} />
          Tambah Kategori
        </button>
      </div>

      {/* Concert Filter Card */}
      <div className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          Pilih Konser Aktif:
        </label>
        <select
          value={selectedEventId ?? ""}
          onChange={(e) => void handleEventChange(Number(e.target.value))}
          className="rounded-xl border border-neutral-200 bg-[#f6f4ef] px-4 py-2 text-sm font-bold text-neutral-900 outline-none focus:border-amber-500 sm:min-w-[300px]"
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title} ({ev.status})
            </option>
          ))}
        </select>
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
                <th className="px-6 py-4 font-bold">Kategori</th>
                <th className="px-5 py-4 font-bold">Harga</th>
                <th className="px-4 py-4 text-right font-bold">Kuota</th>
                <th className="px-4 py-4 text-right font-bold">Terjual</th>
                <th className="px-4 py-4 text-right font-bold">Dipesan</th>
                <th className="px-4 py-4 text-right font-bold">Tersedia</th>
                <th className="px-6 py-4 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-neutral-500">
                    Memuat kategori tiket...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-neutral-500">
                    <Ticket className="mx-auto mb-2 text-neutral-400" size={26} />
                    <span className="text-xs">Belum ada kategori tiket untuk konser ini.</span>
                  </td>
                </tr>
              ) : (
                categories.map((cat) => {
                  const av = availability.find((a) => a.category_id === cat.id);
                  return (
                    <tr key={cat.id} className="transition-colors hover:bg-[#faf8f4]">
                      <td className="px-6 py-4 font-extrabold text-neutral-950">{cat.name}</td>
                      <td className="px-5 py-4 font-mono text-xs font-bold text-neutral-800">
                        {formatRupiah(cat.price)}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-xs">{cat.quota}</td>
                      <td className="px-4 py-4 text-right font-mono text-xs font-bold text-emerald-600">
                        {av?.sold ?? 0}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-xs font-semibold text-amber-600">
                        {av?.reserved ?? 0}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-xs font-bold text-neutral-900">
                        {av?.available ?? cat.quota}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEdit(cat)}
                            className="rounded-xl border border-neutral-200 bg-white p-2 text-neutral-700 transition-colors hover:border-amber-400 hover:bg-amber-50"
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => void handleDelete(cat)}
                            className="rounded-xl border border-red-200 bg-white p-2 text-red-600 transition-colors hover:bg-red-50"
                            title="Hapus"
                          >
                            <Trash2 size={14} />
                          </button>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-6 shadow-2xl md:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-100 pb-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Formulir Kategori
                </span>
                <h2 className="text-lg font-black text-neutral-950">
                  {editing ? "Edit Kategori Tiket" : "Tambah Kategori Tiket"}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  Nama Kategori *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VIP / Regular / Festival"
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  Harga (IDR) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="500000"
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  Kuota Tiket *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step="1"
                  value={quota}
                  onChange={(e) => setQuota(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-300 py-3 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-amber-400 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] hover:bg-amber-300 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
