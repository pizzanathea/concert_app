"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AtSign,
  CalendarDays,
  Check,
  CheckCircle2,
  Disc3,
  Loader2,
  MapPin,
  Music2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  AdminApiError,
  createArtist,
  deleteArtist,
  fetchAllAdminEvents,
  fetchArtists,
  getAdminToken,
  replaceEventArtists,
  resolveMediaUrl,
  updateArtist,
  uploadAdminMedia,
  type AdminArtist,
  type AdminEvent,
} from "@/lib/admin-api";

const GENRE_PRESETS = ["Pop", "Indie", "Jazz", "R&B", "Rock", "Electronic", "Hip-Hop"];

function normalizeSocialUrl(raw: string, kind: "instagram" | "spotify"): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (kind === "instagram" && trimmed.startsWith("@")) {
    const handle = trimmed.slice(1).trim();
    return handle ? `https://instagram.com/${handle}` : null;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export default function AdminArtistsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [artists, setArtists] = useState<AdminArtist[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArtist | null>(null);
  const [name, setName] = useState("");
  const [genre, setGenre] = useState("");
  const [origin, setOrigin] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [selectedEventIds, setSelectedEventIds] = useState<number[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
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
      const [artistList, eventList] = await Promise.all([
        fetchArtists(),
        fetchAllAdminEvents(),
      ]);
      setArtists(artistList);
      setEvents(eventList);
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

  // Map artistId -> all concerts (including draft/completed) from admin events
  const eventsByArtistId = useMemo(() => {
    const map = new Map<number, AdminEvent[]>();
    for (const ev of events) {
      for (const art of ev.artists ?? []) {
        const list = map.get(art.id) ?? [];
        list.push(ev);
        map.set(art.id, list);
      }
    }
    return map;
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return artists;
    return artists.filter((a) => {
      const linkedEvents = eventsByArtistId.get(a.id) ?? [];
      return (
        a.name.toLowerCase().includes(q) ||
        (a.genre ?? "").toLowerCase().includes(q) ||
        (a.origin ?? "").toLowerCase().includes(q) ||
        (a.description ?? "").toLowerCase().includes(q) ||
        linkedEvents.some((ev) => ev.title.toLowerCase().includes(q))
      );
    });
  }, [artists, eventsByArtistId, query]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setGenre("");
    setOrigin("");
    setDescription("");
    setPhoto("");
    setInstagramUrl("");
    setSpotifyUrl("");
    setSelectedEventIds([]);
    setUploadError(null);
    setModalOpen(true);
  };

  const openEdit = (artist: AdminArtist) => {
    const linked = eventsByArtistId.get(artist.id) ?? [];
    setEditing(artist);
    setName(artist.name);
    setGenre(artist.genre ?? "");
    setOrigin(artist.origin ?? "");
    setDescription(artist.description ?? "");
    setPhoto(artist.photo ?? "");
    setInstagramUrl(artist.instagram_url ?? "");
    setSpotifyUrl(artist.spotify_url ?? "");
    setSelectedEventIds(linked.map((ev) => ev.id));
    setUploadError(null);
    setModalOpen(true);
  };

  const toggleEventSelection = (eventId: number) => {
    setSelectedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingPhoto(true);
    setUploadError(null);
    try {
      const uploaded = await uploadAdminMedia(file);
      setPhoto(uploaded.url);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setUploadError(
        err instanceof AdminApiError
          ? err.message
          : "Gagal upload foto. Pastikan format JPG/PNG/WebP maks. 5MB."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama artis wajib diisi.");
      return;
    }

    const normalizedIg = normalizeSocialUrl(instagramUrl, "instagram");
    const normalizedSpotify = normalizeSocialUrl(spotifyUrl, "spotify");

    if (normalizedIg && !/^https?:\/\//i.test(normalizedIg)) {
      setUploadError("Link Instagram harus berupa URL valid (https://...) atau @username.");
      return;
    }
    if (normalizedSpotify && !/^https?:\/\//i.test(normalizedSpotify)) {
      setUploadError("Link Spotify harus berupa URL valid (https://open.spotify.com/...).");
      return;
    }

    setSaving(true);
    setError(null);
    setUploadError(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        photo: photo.trim() ? photo.trim() : null,
        genre: genre.trim() ? genre.trim() : null,
        origin: origin.trim() ? origin.trim() : null,
        instagram_url: normalizedIg,
        spotify_url: normalizedSpotify,
      };

      const savedArtist = editing
        ? await updateArtist(editing.id, payload)
        : await createArtist(payload);

      // Sync concert lineup assignments for every concert whose membership changed
      const syncTargets = events.filter((ev) => {
        const currentlyHas = (ev.artists ?? []).some((a) => a.id === savedArtist.id);
        const shouldHave = selectedEventIds.includes(ev.id);
        return currentlyHas !== shouldHave;
      });

      if (syncTargets.length > 0) {
        await Promise.all(
          syncTargets.map((ev) => {
            const currentIds = (ev.artists ?? []).map((a) => a.id);
            const shouldHave = selectedEventIds.includes(ev.id);
            const nextIds = shouldHave
              ? Array.from(new Set([...currentIds, savedArtist.id]))
              : currentIds.filter((id) => id !== savedArtist.id);
            return replaceEventArtists(ev.id, nextIds);
          })
        );
      }

      if (editing) {
        showToast(
          syncTargets.length > 0
            ? `Artis diperbarui & lineup ${syncTargets.length} konser disinkronkan.`
            : "Data artis berhasil diperbarui."
        );
      } else {
        showToast(
          selectedEventIds.length > 0
            ? `Artis ditambahkan & langsung masuk ke ${selectedEventIds.length} konser.`
            : "Artis baru berhasil ditambahkan."
        );
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setUploadError(err instanceof AdminApiError ? err.message : "Gagal menyimpan data artis.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (artist: AdminArtist) => {
    const linked = eventsByArtistId.get(artist.id) ?? [];
    const confirmMsg =
      linked.length > 0
        ? `Artis "${artist.name}" masih terpasang di ${linked.length} konser. Lepas dari konser dulu di menu Edit sebelum menghapus, atau lanjut mencoba hapus?`
        : `Hapus artis "${artist.name}"?`;
    if (!window.confirm(confirmMsg)) return;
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

  const previewPhotoUrl = resolveMediaUrl(photo);

  return (
    <div className="space-y-6 px-6 py-8 text-neutral-900 md:px-8">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 border border-amber-400/50 bg-[#0B0B0B] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl">
          <CheckCircle2 size={17} className="text-amber-400" />
          {toast}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Master Data · {artists.length} Artis
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Kelola Artis &amp; Lineup
          </h1>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] shadow-sm transition-colors hover:bg-amber-300"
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
          placeholder="Cari nama artis, genre, asal, atau konser..."
          className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 shadow-sm outline-none focus:border-amber-500"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-[#faf8f4] text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="px-5 py-4 font-bold">Artis</th>
                <th className="px-4 py-4 font-bold">Genre</th>
                <th className="px-4 py-4 font-bold">Tampil di Konser</th>
                <th className="px-4 py-4 font-bold">Bio</th>
                <th className="px-5 py-4 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-neutral-500">
                    Memuat data artis...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                    <Music2 className="mx-auto mb-2 text-neutral-400" size={26} />
                    <span className="text-xs">Belum ada data artis yang cocok.</span>
                  </td>
                </tr>
              ) : (
                filtered.map((artist) => {
                  const thumb = resolveMediaUrl(artist.photo);
                  const linkedEvents = eventsByArtistId.get(artist.id) ?? [];
                  return (
                    <tr key={artist.id} className="transition-colors hover:bg-[#faf8f4]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-[#0B0B0B]">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={artist.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-amber-400">
                                <Music2 size={16} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-neutral-950">{artist.name}</span>
                              <span className="font-mono text-[10px] text-neutral-400">
                                #{artist.id}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[11px] text-neutral-500">
                              {artist.origin ? (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin size={11} className="text-amber-600" />
                                  {artist.origin}
                                </span>
                              ) : null}
                              {artist.instagram_url ? (
                                <a
                                  href={artist.instagram_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-neutral-600 hover:text-amber-700"
                                >
                                  <AtSign size={11} />
                                  IG
                                </a>
                              ) : null}
                              {artist.spotify_url ? (
                                <a
                                  href={artist.spotify_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-neutral-600 hover:text-emerald-700"
                                >
                                  <Disc3 size={11} />
                                  Spotify
                                </a>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {artist.genre ? (
                          <span className="inline-block border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
                            {artist.genre}
                          </span>
                        ) : (
                          <span className="text-xs text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {linkedEvents.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {linkedEvents.map((ev) => (
                              <span
                                key={ev.id}
                                className="inline-flex items-center gap-1 border border-neutral-200 bg-[#faf8f4] px-2 py-0.5 text-[11px] font-semibold text-neutral-800"
                              >
                                <CalendarDays size={11} className="text-amber-600" />
                                {ev.title}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs italic text-neutral-400">Belum dijadwalkan</span>
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-4 text-xs leading-5 text-neutral-600">
                        <p className="line-clamp-2">{artist.description || "—"}</p>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEdit(artist)}
                            className="rounded-lg border border-neutral-200 bg-white p-2 text-neutral-700 transition-colors hover:border-amber-400 hover:bg-amber-50"
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => void handleDelete(artist)}
                            className="rounded-lg border border-red-200 bg-white p-2 text-red-600 transition-colors hover:bg-red-50"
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
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-black/10 bg-white p-6 shadow-2xl md:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-neutral-100 pb-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Formulir Artis
                </span>
                <h2 className="text-lg font-black text-neutral-950">
                  {editing ? "Edit Data Artis" : "Tambah Artis Baru"}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X size={18} />
              </button>
            </div>

            {uploadError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {uploadError}
              </div>
            )}

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              {/* Foto Upload + Live Preview */}
              <div className="rounded-xl border border-neutral-200 bg-[#faf8f4] p-4">
                <label className="mb-2.5 block text-xs font-bold text-neutral-800">
                  Foto Artis (Upload atau URL)
                </label>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-black/15 bg-[#0B0B0B]">
                    {previewPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewPhotoUrl}
                        alt={name || "Preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-neutral-500">
                        <Music2 size={20} className="text-amber-400" />
                        <span className="text-[9px] uppercase tracking-wider text-white/50">
                          Preview
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handlePhotoFileChange(e)}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0B] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
                      >
                        {uploadingPhoto ? (
                          <Loader2 size={14} className="animate-spin text-amber-400" />
                        ) : (
                          <Upload size={14} className="text-amber-400" />
                        )}
                        {uploadingPhoto ? "Mengupload..." : "Pilih dari Komputer"}
                      </button>
                      {photo.trim() && (
                        <button
                          type="button"
                          onClick={() => setPhoto("")}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-neutral-600 hover:border-red-300 hover:text-red-600"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={photo}
                      onChange={(e) => setPhoto(e.target.value)}
                      placeholder="atau tempel URL foto (https://...)"
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-500"
                    />
                    <p className="text-[11px] text-neutral-500">
                      Format JPG, PNG, atau WebP (maks. 5 MB). Foto langsung tampil di Web &amp; Mobile.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  Nama Artis / Band *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Hindia, The 1975, Ella Mai"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Genre Musik
                  </label>
                  <input
                    type="text"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    placeholder="Contoh: Indie Pop, R&B, Jazz"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {GENRE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setGenre(preset)}
                        className={`border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                          genre.toLowerCase() === preset.toLowerCase()
                            ? "border-[#0B0B0B] bg-[#0B0B0B] text-amber-400"
                            : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-400"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Asal / Negara
                  </label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Contoh: Jakarta, Indonesia"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">
                  Deskripsi / Bio Singkat
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Highlight prestasi, album terbaru, atau gaya panggung artis..."
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-neutral-700">
                    <AtSign size={12} className="text-neutral-500" />
                    Instagram (opsional)
                  </label>
                  <input
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="@username atau https://instagram.com/..."
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-xs outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-neutral-700">
                    <Disc3 size={12} className="text-neutral-500" />
                    Spotify (opsional)
                  </label>
                  <input
                    type="text"
                    value={spotifyUrl}
                    onChange={(e) => setSpotifyUrl(e.target.value)}
                    placeholder="https://open.spotify.com/artist/..."
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-xs outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Assign langsung ke Konser */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-bold text-neutral-700">
                    Tampil di Konser (opsional)
                  </label>
                  <span className="text-[11px] font-medium text-neutral-500">
                    {selectedEventIds.length} dipilih
                  </span>
                </div>
                {events.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-neutral-300 px-3.5 py-3 text-xs text-neutral-500">
                    Belum ada konser tersedia. Buat konser dulu di tab Konser.
                  </p>
                ) : (
                  <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-neutral-200 bg-[#faf8f4] p-2.5">
                    {events.map((ev) => {
                      const checked = selectedEventIds.includes(ev.id);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => toggleEventSelection(ev.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                            checked
                              ? "border-[#0B0B0B] bg-[#0B0B0B] text-white"
                              : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400"
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <span className="block truncate text-xs font-bold">{ev.title}</span>
                            <span
                              className={`block text-[10px] ${
                                checked ? "text-white/65" : "text-neutral-500"
                              }`}
                            >
                              {ev.event_date.slice(0, 10)} · {ev.location}
                            </span>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? "border-amber-400 bg-amber-400 text-[#0B0B0B]"
                                : "border-neutral-300 bg-white"
                            }`}
                          >
                            {checked && <Check size={12} strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-lg border border-neutral-300 py-3 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="flex-1 rounded-lg bg-amber-400 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] hover:bg-amber-300 disabled:opacity-50"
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
