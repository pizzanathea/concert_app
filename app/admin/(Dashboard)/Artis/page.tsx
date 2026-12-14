"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Music2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  AdminApiError,
  createArtist,
  deleteArtist,
  fetchArtists,
  getAdminToken,
  updateArtist,
  type AdminArtist,
} from "@/lib/admin-api";

export default function AdminArtistsPage() {
  const router = useRouter();
  const [artists, setArtists] = useState<AdminArtist[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArtist | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState("");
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
      const list = await fetchArtists();
      setArtists(list);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal memuat data artis.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return artists;
    return artists.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.description ?? "").toLowerCase().includes(q)
    );
  }, [artists, query]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setPhoto("");
    setModalOpen(true);
  };

  const openEdit = (artist: AdminArtist) => {
    setEditing(artist);
    setName(artist.name);
    setDescription(artist.description ?? "");
    setPhoto(artist.photo ?? "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama artis wajib diisi.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        photo: photo.trim() ? photo.trim() : null,
      };
      if (editing) {
        await updateArtist(editing.id, payload);
        showToast("Data artis berhasil diperbarui.");
      } else {
        await createArtist(payload);
        showToast("Artis baru berhasil ditambahkan.");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menyimpan data artis.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (artist: AdminArtist) => {
    if (!window.confirm(`Hapus artis "${artist.name}"?`)) return;
    setError(null);
    try {
      await deleteArtist(artist.id);
      showToast("Artis berhasil dihapus.");
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menghapus artis.");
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

      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Master Data · {artists.length} Artis
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Kelola Artis &amp; Penyanyi
          </h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] shadow-sm transition-colors hover:bg-amber-300"
        >
          <Plus size={16} />
          Tambah Artis
        </button>
      </div>

      <div className="relative max-w-md">
        <Search
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama artis atau deskripsi..."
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
                <th className="px-6 py-4 font-bold">ID</th>
                <th className="px-5 py-4 font-bold">Artis</th>
                <th className="px-5 py-4 font-bold">Deskripsi</th>
                <th className="px-6 py-4 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-xs text-neutral-500">
                    Memuat data artis...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-neutral-500">
                    <Music2 className="mx-auto mb-2 text-neutral-400" size={26} />
                    <span className="text-xs">Belum ada data artis.</span>
                  </td>
                </tr>
              ) : (
                filtered.map((artist) => (
                  <tr key={artist.id} className="transition-colors hover:bg-[#faf8f4]">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-neutral-400">
                      #{artist.id}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-black/10 bg-[#0B0B0B]">
                          {artist.photo && /^https?:\/\//i.test(artist.photo) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={artist.photo}
                              alt={artist.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-amber-400">
                              <Music2 size={15} />
                            </div>
                          )}
                        </div>
                        <span className="font-extrabold text-neutral-950">{artist.name}</span>
                      </div>
                    </td>
                    <td className="max-w-md px-5 py-4 text-xs leading-5 text-neutral-600">
                      {artist.description || "-"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEdit(artist)}
                          className="rounded-xl border border-neutral-200 bg-white p-2 text-neutral-700 transition-colors hover:border-amber-400 hover:bg-amber-50"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => void handleDelete(artist)}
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
          <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-6 shadow-2xl md:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-100 pb-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Formulir Artis
                </span>
                <h2 className="text-lg font-black text-neutral-950">
                  {editing ? "Edit Artis" : "Tambah Artis Baru"}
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
                  Nama Artis *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">Deskripsi</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  URL Foto (opsional)
                </label>
                <input
                  type="text"
                  value={photo}
                  onChange={(e) => setPhoto(e.target.value)}
                  placeholder="https://..."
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
