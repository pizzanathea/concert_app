"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, Music2 } from "lucide-react";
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
    <div className="space-y-6 bg-white px-6 py-8 text-neutral-900 md:px-8">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
            Master Data
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 md:text-3xl">
            Kelola Artis &amp; Penyanyi
          </h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-neutral-950 shadow-sm transition-colors hover:bg-amber-300"
        >
          <Plus size={16} />
          Tambah Artis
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
              <th className="px-5 py-4 font-bold">ID</th>
              <th className="px-5 py-4 font-bold">Nama Artis</th>
              <th className="px-5 py-4 font-bold">Deskripsi</th>
              <th className="px-5 py-4 text-right font-bold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-neutral-500">
                  Memuat data artis...
                </td>
              </tr>
            ) : artists.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-neutral-500">
                  <Music2 className="mx-auto mb-2 text-neutral-400" size={24} />
                  Belum ada data artis.
                </td>
              </tr>
            ) : (
              artists.map((artist) => (
                <tr key={artist.id} className="hover:bg-neutral-50/70">
                  <td className="px-5 py-4 font-mono text-xs text-neutral-500">#{artist.id}</td>
                  <td className="px-5 py-4 font-bold text-neutral-900">{artist.name}</td>
                  <td className="px-5 py-4 text-neutral-600">{artist.description || "-"}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => openEdit(artist)}
                        className="rounded-lg border border-neutral-200 p-2 text-neutral-700 hover:bg-neutral-100"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => void handleDelete(artist)}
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
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 className="text-lg font-bold text-neutral-900">
                {editing ? "Edit Artis" : "Tambah Artis"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-neutral-400 hover:text-neutral-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Nama Artis *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Deskripsi</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">URL Foto (opsional)</label>
                <input
                  type="text"
                  value={photo}
                  onChange={(e) => setPhoto(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
              </div>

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
