"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import {
  AdminApiError,
  createEvent,
  deleteEvent,
  fetchAllAdminEvents,
  fetchArtists,
  getAdminToken,
  replaceEventArtists,
  resolveMediaUrl,
  updateEvent,
  updateEventSalesStatus,
  uploadAdminMedia,
  type AdminArtist,
  type AdminEvent,
} from "@/lib/admin-api";

function statusPillClass(status: AdminEvent["status"]) {
  if (status === "published") return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (status === "draft") return "bg-amber-100 text-amber-800 border-amber-200";
  if (status === "completed") return "bg-blue-100 text-blue-800 border-blue-200";
  return "bg-red-100 text-red-700 border-red-200";
}

export default function AdminEventsPage() {
  const router = useRouter();
  const posterInputRef = useRef<HTMLInputElement | null>(null);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [artists, setArtists] = useState<AdminArtist[]>([]);
  const [query, setQuery] = useState("");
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
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.status.toLowerCase().includes(q)
    );
  }, [events, query]);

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
    setPosterError(null);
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
    setPosterError(null);
    setModalOpen(true);
  };

  const handlePosterFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingPoster(true);
    setPosterError(null);
    try {
      const uploaded = await uploadAdminMedia(file);
      setImage(uploaded.url);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setPosterError(
        err instanceof AdminApiError
          ? err.message
          : "Gagal upload poster. Gunakan JPG/PNG/WebP maks. 5MB."
      );
    } finally {
      setUploadingPoster(false);
    }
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
    <div className="space-y-6 px-6 py-8 text-neutral-900 md:px-8">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl border border-amber-400/40 bg-[#0B0B0B] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl">
          <CheckCircle2 size={17} className="text-amber-400" />
          {toast}
        </div>
      )}

      {/* Header Band */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Manajemen Konser · {events.length} Event
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Kelola Event &amp; Status Penjualan
          </h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] shadow-sm transition-colors hover:bg-amber-300"
        >
          <Plus size={16} />
          Tambah Konser
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama konser, lokasi, atau status..."
          className="w-full rounded-2xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 shadow-sm outline-none focus:border-amber-500"
        />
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
                <th className="px-6 py-4 font-bold">Konser &amp; Lineup</th>
                <th className="px-5 py-4 font-bold">Tanggal &amp; Lokasi</th>
                <th className="px-5 py-4 font-bold">Status</th>
                <th className="px-5 py-4 font-bold">Penjualan</th>
                <th className="px-6 py-4 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-neutral-500">
                    Memuat data konser...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                    <CalendarDays className="mx-auto mb-2 text-neutral-400" size={26} />
                    <span className="text-xs">Belum ada konser yang cocok.</span>
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => (
                  <tr key={ev.id} className="transition-colors hover:bg-[#faf8f4]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-[#0B0B0B]">
                          {resolveMediaUrl(ev.image) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveMediaUrl(ev.image) ?? ""}
                              alt={ev.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-amber-400">
                              <CalendarDays size={18} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <strong className="block font-extrabold text-neutral-950">
                            {ev.title}
                          </strong>
                          <span className="block truncate text-xs text-neutral-500">
                            {(ev.artists ?? []).map((a) => a.name).join(" · ") || "Tanpa artis"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-mono text-xs font-bold text-neutral-800">
                        {ev.event_date.slice(0, 10)}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500">
                        <MapPin size={12} className="shrink-0 text-amber-600" />
                        <span>{ev.location}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusPillClass(
                          ev.status
                        )}`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => void handleToggleSales(ev)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition-transform hover:scale-[1.02] ${
                          ev.sales_status === "open"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {ev.sales_status === "open" ? <Unlock size={12} /> : <Lock size={12} />}
                        {ev.sales_status === "open"
                          ? "OPEN (Tutup)"
                          : `${ev.sales_status.toUpperCase()} (Buka)`}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEdit(ev)}
                          className="rounded-xl border border-neutral-200 bg-white p-2 text-neutral-700 transition-colors hover:border-amber-400 hover:bg-amber-50"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => void handleDelete(ev)}
                          className="rounded-xl border border-red-200 bg-white p-2 text-red-600 transition-colors hover:bg-red-50"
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
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-black/10 bg-white p-6 shadow-2xl md:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-100 pb-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Formulir Konser
                </span>
                <h2 className="text-lg font-black text-neutral-950">
                  {editing ? "Edit Konser" : "Tambah Konser Baru"}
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
                  Judul Konser *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">Lokasi *</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">Tanggal *</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">Jam Mulai</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as AdminEvent["status"])}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                  >
                    <option value="published">published</option>
                    <option value="draft">draft</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Status Penjualan
                  </label>
                  <select
                    value={salesStatus}
                    onChange={(e) => setSalesStatus(e.target.value as AdminEvent["sales_status"])}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                  >
                    <option value="open">open</option>
                    <option value="not_started">not_started</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">Deskripsi *</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div className="rounded-xl border border-neutral-200 bg-[#faf8f4] p-3.5">
                <label className="mb-2 block text-xs font-bold text-neutral-700">
                  Poster Konser (Upload atau URL)
                </label>
                {posterError && (
                  <p className="mb-2 text-xs font-medium text-red-600">{posterError}</p>
                )}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-black/15 bg-[#0B0B0B]">
                    {resolveMediaUrl(image) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveMediaUrl(image) ?? ""}
                        alt={title || "Poster preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-amber-400">
                        <CalendarDays size={18} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      ref={posterInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handlePosterFileChange(e)}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={uploadingPoster}
                        onClick={() => posterInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0B] px-3 py-1.5 text-xs font-bold text-white hover:bg-neutral-800 disabled:opacity-50"
                      >
                        {uploadingPoster ? (
                          <Loader2 size={13} className="animate-spin text-amber-400" />
                        ) : (
                          <Upload size={13} className="text-amber-400" />
                        )}
                        {uploadingPoster ? "Mengupload..." : "Pilih dari Komputer"}
                      </button>
                      {image.trim() && (
                        <button
                          type="button"
                          onClick={() => setImage("")}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-600 hover:border-red-300 hover:text-red-600"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      placeholder="atau tempel URL poster (https://...)"
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {artists.length > 0 && (
                <div>
                  <label className="mb-2 block text-xs font-bold text-neutral-700">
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
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                            active
                              ? "border-amber-500 bg-[#0B0B0B] text-amber-400"
                              : "border-neutral-200 bg-[#f6f4ef] text-neutral-600 hover:border-neutral-400"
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
                  className="flex-1 rounded-xl border border-neutral-300 py-3 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPoster}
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
