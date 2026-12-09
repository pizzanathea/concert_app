"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Lock, Pencil, Plus, Trash2, Unlock, X } from "lucide-react";
import {
  AdminApiError,
  createEvent,
  deleteEvent,
  fetchAllAdminEvents,
  fetchArtists,
  getAdminToken,
  replaceEventArtists,
  updateEvent,
  updateEventSalesStatus,
  type AdminArtist,
  type AdminEvent,
} from "@/lib/admin-api";

export default function AdminEventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [artists, setArtists] = useState<AdminArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminEvent | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("2027-07-18");
  const [startTime, setStartTime] = useState("19:00");
  const [image, setImage] = useState("");
  const [status, setStatus] = useState<AdminEvent["status"]>("published");
  const [salesStatus, setSalesStatus] = useState<AdminEvent["sales_status"]>("open");
  const [selectedArtistIds, setSelectedArtistIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [evList, artList] = await Promise.all([fetchAllAdminEvents(), fetchArtists()]);
      setEvents(evList);
      setArtists(artList);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal memuat data konser.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setLocation("");
    setEventDate("2027-07-18");
    setStartTime("19:00");
    setImage("");
    setStatus("published");
    setSalesStatus("open");
    setSelectedArtistIds([]);
    setModalOpen(true);
  };

  const openEdit = (ev: AdminEvent) => {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setLocation(ev.location);
    setEventDate(ev.event_date.slice(0, 10));
    setStartTime(ev.start_time ? ev.start_time.slice(11, 16) : "");
    setImage(ev.image ?? "");
    setStatus(ev.status);
    setSalesStatus(ev.sales_status);
    setSelectedArtistIds((ev.artists ?? []).map((a) => a.id));
    setModalOpen(true);
  };

  const toggleArtist = (id: number) => {
    setSelectedArtistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const cleanTime = startTime.trim().slice(0, 5);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        event_date: `${eventDate}T00:00:00Z`,
        start_time: cleanTime ? `1970-01-01T${cleanTime}:00Z` : null,
        image: image.trim() ? image.trim() : null,
        status,
        sales_status: salesStatus,
      };
      let saved: AdminEvent;
      if (editing) {
        saved = await updateEvent(editing.id, payload);
        showToast("Data konser diperbarui.");
      } else {
        saved = await createEvent(payload);
        showToast("Konser baru berhasil dibuat.");
      }
      await replaceEventArtists(saved.id, selectedArtistIds);
      setModalOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menyimpan konser.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSales = async (ev: AdminEvent) => {
    const nextStatus = ev.sales_status === "open" ? "closed" : "open";
    setError(null);
    try {
      await updateEventSalesStatus(ev.id, nextStatus);
      showToast(
        nextStatus === "closed"
          ? `Penjualan "${ev.title}" ditutup.`
          : `Penjualan "${ev.title}" dibuka.`
      );
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal mengubah status penjualan.");
    }
  };

  const handleDelete = async (ev: AdminEvent) => {
    if (!window.confirm(`Hapus konser "${ev.title}"?`)) return;
    setError(null);
    try {
      await deleteEvent(ev.id);
      showToast("Konser dihapus.");
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menghapus konser.");
    }
  };

  return (
    <div className="space-y-6 bg-white px-6 py-8 text-neutral-900 md:px-8">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
            Manajemen Konser
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 md:text-3xl">
            Kelola Event &amp; Status Penjualan
          </h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-neutral-950 shadow-sm hover:bg-amber-300"
        >
          <Plus size={16} />
          Tambah Konser
        </button>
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
              <th className="px-5 py-4 font-bold">Konser</th>
              <th className="px-5 py-4 font-bold">Tanggal &amp; Lokasi</th>
              <th className="px-5 py-4 font-bold">Status</th>
              <th className="px-5 py-4 font-bold">Penjualan</th>
              <th className="px-5 py-4 text-right font-bold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-neutral-500">
                  Memuat data konser...
                </td>
              </tr>
            ) : events.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-neutral-500">
                  <CalendarDays className="mx-auto mb-2 text-neutral-400" size={24} />
                  Belum ada konser.
                </td>
              </tr>
            ) : (
              events.map((ev) => (
                <tr key={ev.id} className="hover:bg-neutral-50/70">
                  <td className="px-5 py-4">
                    <strong className="block font-bold text-neutral-900">{ev.title}</strong>
                    <span className="text-xs text-neutral-500">
                      {(ev.artists ?? []).map((a) => a.name).join(", ") || "Tanpa artis"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-neutral-600">
                    <div className="font-mono text-xs">{ev.event_date.slice(0, 10)}</div>
                    <div className="text-xs text-neutral-500">{ev.location}</div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full border border-neutral-200 px-2.5 py-0.5 text-xs font-semibold uppercase text-neutral-700">
                      {ev.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => void handleToggleSales(ev)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        ev.sales_status === "open"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {ev.sales_status === "open" ? <Unlock size={12} /> : <Lock size={12} />}
                      {ev.sales_status === "open" ? "OPEN (Klik untuk Tutup)" : `${ev.sales_status.toUpperCase()} (Klik Buka)`}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => openEdit(ev)}
                        className="rounded-lg border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-100"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => void handleDelete(ev)}
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                        title="Hapus"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 className="text-lg font-bold text-neutral-900">
                {editing ? "Edit Konser" : "Tambah Konser"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Judul Konser *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Lokasi *</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Tanggal *</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Jam Mulai</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AdminEvent["status"])}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                  >
                    <option value="published">published</option>
                    <option value="draft">draft</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Status Penjualan</label>
                  <select
                    value={salesStatus}
                    onChange={(e) => setSalesStatus(e.target.value as AdminEvent["sales_status"])}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                  >
                    <option value="open">open</option>
                    <option value="not_started">not_started</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Deskripsi *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">URL Poster (opsional)</label>
                <input
                  type="text"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>

              {artists.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                    Lineup Artis
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {artists.map((art) => {
                      const active = selectedArtistIds.includes(art.id);
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => toggleArtist(art.id)}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                            active
                              ? "border-amber-500 bg-amber-100 text-amber-900"
                              : "border-neutral-200 bg-neutral-50 text-neutral-600"
                          }`}
                        >
                          {art.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-neutral-300 py-2.5 text-xs font-bold text-neutral-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-300 disabled:opacity-50"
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
