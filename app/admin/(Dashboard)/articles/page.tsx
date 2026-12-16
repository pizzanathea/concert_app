"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  AdminApiError,
  createArticle,
  deleteArticle,
  fetchAdminArticles,
  getAdminToken,
  getAdminUser,
  resolveMediaUrl,
  updateArticle,
  uploadAdminMedia,
  type Article,
} from "@/lib/admin-api";
import {
  ArticleContentRenderer,
  estimateReadMinutes,
  formatArticleDate,
  slugifyClient,
} from "@/lib/article-content";

const CATEGORY_PRESETS = [
  "News",
  "Festival Guide",
  "Lineup",
  "Artist Spotlight",
  "Tips & Guide",
  "Recap",
];

export default function AdminArticlesPage() {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [articles, setArticles] = useState<Article[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [editing, setEditing] = useState<Article | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState("News");
  const [authorName, setAuthorName] = useState("Z FEST Editorial");
  const [status, setStatus] = useState<"draft" | "published">("published");
  const [coverImage, setCoverImage] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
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
      const list = await fetchAdminArticles();
      setArticles(list);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal memuat data artikel.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    let published = 0;
    let draft = 0;
    for (const a of articles) {
      if (a.status === "published") published += 1;
      else draft += 1;
    }
    return { all: articles.length, published, draft };
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.author_name.toLowerCase().includes(q) ||
        (a.excerpt ?? "").toLowerCase().includes(q)
      );
    });
  }, [articles, query, statusFilter]);

  const openCreate = () => {
    const admin = getAdminUser();
    setEditing(null);
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setCategory("News");
    setAuthorName(admin?.name ? `${admin.name} · Z FEST` : "Z FEST Editorial");
    setStatus("published");
    setCoverImage("");
    setExcerpt("");
    setContent("");
    setFormError(null);
    setEditorTab("write");
    setModalOpen(true);
  };

  const openEdit = (article: Article) => {
    setEditing(article);
    setTitle(article.title);
    setSlug(article.slug);
    setSlugTouched(true);
    setCategory(article.category);
    setAuthorName(article.author_name);
    setStatus(article.status);
    setCoverImage(article.cover_image ?? "");
    setExcerpt(article.excerpt ?? "");
    setContent(article.content);
    setFormError(null);
    setEditorTab("write");
    setModalOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyClient(val));
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    setFormError(null);
    try {
      const uploaded = await uploadAdminMedia(file);
      setCoverImage(uploaded.url);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setFormError(
        err instanceof AdminApiError
          ? err.message
          : "Gagal upload cover. Gunakan JPG/PNG/WebP maks. 5 MB."
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError("Judul dan isi artikel wajib diisi.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        category: category.trim() || "News",
        excerpt: excerpt.trim() ? excerpt.trim() : null,
        content: content.trim(),
        cover_image: coverImage.trim() ? coverImage.trim() : null,
        author_name: authorName.trim() || "Z FEST Editorial",
        status,
      };
      if (editing) {
        await updateArticle(editing.id, payload);
        showToast("Artikel berhasil diperbarui.");
      } else {
        await createArticle(payload);
        showToast(
          status === "published"
            ? "Artikel baru berhasil diterbitkan ke website."
            : "Artikel disimpan sebagai draft."
        );
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setFormError(err instanceof AdminApiError ? err.message : "Gagal menyimpan artikel.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (article: Article) => {
    const nextStatus = article.status === "published" ? "draft" : "published";
    setError(null);
    try {
      await updateArticle(article.id, {
        title: article.title,
        slug: article.slug,
        category: article.category,
        excerpt: article.excerpt,
        content: article.content,
        cover_image: article.cover_image,
        author_name: article.author_name,
        status: nextStatus,
      });
      showToast(
        nextStatus === "published"
          ? `"${article.title}" diterbitkan.`
          : `"${article.title}" dipindah ke draft.`
      );
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal mengubah status artikel.");
    }
  };

  const handleDelete = async (article: Article) => {
    if (!window.confirm(`Hapus artikel "${article.title}" secara permanen?`)) return;
    setError(null);
    try {
      await deleteArticle(article.id);
      showToast("Artikel berhasil dihapus.");
      await loadData();
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof AdminApiError ? err.message : "Gagal menghapus artikel.");
    }
  };

  const coverPreviewUrl = resolveMediaUrl(coverImage);

  return (
    <div className="space-y-6 px-6 py-8 text-neutral-900 md:px-8">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 border border-amber-400/50 bg-[#0B0B0B] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl">
          <CheckCircle2 size={17} className="text-amber-400" />
          {toast}
        </div>
      )}

      {/* Header Band */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Editorial CMS · {counts.published} Tayang · {counts.draft} Draft
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Kelola Article &amp; Konten Web
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/articles"
            target="_blank"
            className="inline-flex items-center gap-1.5 border border-white/20 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white/80 transition-colors hover:border-amber-400 hover:text-amber-300"
          >
            Lihat Halaman Article
            <ArrowUpRight size={14} />
          </Link>
          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] shadow-sm transition-colors hover:bg-amber-300"
          >
            <Plus size={16} />
            Tulis Artikel
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex border border-black/10 bg-white">
          {(
            [
              { key: "all", label: `Semua (${counts.all})` },
              { key: "published", label: `Published (${counts.published})` },
              { key: "draft", label: `Draft (${counts.draft})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-4 py-2 text-xs font-bold transition-colors ${
                statusFilter === tab.key
                  ? "bg-[#0B0B0B] text-amber-400"
                  : "text-neutral-600 hover:bg-[#faf8f4] hover:text-neutral-950"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-sm">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, kategori, slug, penulis..."
            className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-neutral-900 shadow-sm outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Articles Table */}
      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-[#faf8f4] text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="px-5 py-4 font-bold">Artikel</th>
                <th className="px-4 py-4 font-bold">Kategori</th>
                <th className="px-4 py-4 font-bold">Status</th>
                <th className="px-4 py-4 font-bold">Penulis &amp; Tanggal</th>
                <th className="px-5 py-4 text-right font-bold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-neutral-500">
                    Memuat data artikel...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                    <FileText className="mx-auto mb-2 text-neutral-400" size={26} />
                    <span className="text-xs">Belum ada artikel yang cocok.</span>
                  </td>
                </tr>
              ) : (
                filtered.map((article) => {
                  const thumb = resolveMediaUrl(article.cover_image);
                  return (
                    <tr key={article.id} className="transition-colors hover:bg-[#faf8f4]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-[#0B0B0B]">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={article.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-amber-400">
                                <FileText size={16} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 max-w-md">
                            <p className="truncate font-extrabold text-neutral-950">
                              {article.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500">
                              <span className="truncate font-mono">/articles/{article.slug}</span>
                              {article.status === "published" && (
                                <Link
                                  href={`/articles/${article.slug}`}
                                  target="_blank"
                                  className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-700 hover:underline"
                                >
                                  Buka
                                  <ArrowUpRight size={11} />
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-block border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
                          {article.category}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(article)}
                          title="Klik untuk ganti status tayang"
                          className={`border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                            article.status === "published"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-neutral-300 bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                          }`}
                        >
                          {article.status === "published" ? "Published" : "Draft"}
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-xs font-semibold text-neutral-800">
                          {article.author_name}
                        </div>
                        <div className="mt-0.5 text-[11px] text-neutral-500">
                          {formatArticleDate(article.published_at ?? article.updated_at, "id-ID")} ·{" "}
                          {estimateReadMinutes(article.content)} mnt baca
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEdit(article)}
                            className="rounded-lg border border-neutral-200 bg-white p-2 text-neutral-700 transition-colors hover:border-amber-400 hover:bg-amber-50"
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => void handleDelete(article)}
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

      {/* Article Editor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600">
                  Editor Article
                </span>
                <h2 className="text-lg font-black text-neutral-950">
                  {editing ? "Edit Artikel" : "Tulis Artikel Baru"}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex border border-neutral-200 bg-[#faf8f4]">
                  <button
                    type="button"
                    onClick={() => setEditorTab("write")}
                    className={`px-3 py-1.5 text-xs font-bold ${
                      editorTab === "write"
                        ? "bg-[#0B0B0B] text-amber-400"
                        : "text-neutral-600 hover:text-neutral-950"
                    }`}
                  >
                    Tulis
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab("preview")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                      editorTab === "preview"
                        ? "bg-[#0B0B0B] text-amber-400"
                        : "text-neutral-600 hover:text-neutral-950"
                    }`}
                  >
                    <Eye size={13} />
                    Preview
                  </button>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {formError && (
              <div className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <form
              onSubmit={(e) => void handleSave(e)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto px-6 py-5">
                {editorTab === "preview" ? (
                  <div className="mx-auto max-w-2xl rounded-xl border border-black/5 bg-[#f7f5f0] p-6 md:p-8">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-700">
                      <span>{category || "News"}</span>
                      <span>·</span>
                      <span>{authorName || "Z FEST Editorial"}</span>
                      <span>·</span>
                      <span>{estimateReadMinutes(content)} menit baca</span>
                    </div>
                    <h1 className="mt-3 text-2xl font-black leading-tight tracking-tight text-neutral-950 md:text-3xl">
                      {title || "Judul Artikel"}
                    </h1>
                    {excerpt.trim() && (
                      <p className="mt-3 text-sm leading-6 text-neutral-600">{excerpt}</p>
                    )}
                    {coverPreviewUrl && (
                      <div className="mt-5 aspect-[16/9] overflow-hidden rounded-xl bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverPreviewUrl}
                          alt={title || "Cover"}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="mt-6">
                      {content.trim() ? (
                        <ArticleContentRenderer content={content} />
                      ) : (
                        <p className="text-xs italic text-neutral-400">
                          Isi artikel masih kosong.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Cover Image Upload + URL + Preview */}
                    <div className="rounded-xl border border-neutral-200 bg-[#faf8f4] p-4">
                      <label className="mb-2 block text-xs font-bold text-neutral-800">
                        Cover Foto Artikel (Upload atau URL)
                      </label>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <div className="h-24 w-40 shrink-0 overflow-hidden rounded-lg border border-black/15 bg-[#0B0B0B]">
                          {coverPreviewUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={coverPreviewUrl}
                              alt={title || "Preview cover"}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-white/40">
                              <FileText size={18} className="text-amber-400" />
                              <span className="text-[9px] uppercase tracking-wider">16:9 Cover</span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <input
                            ref={coverInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => void handleCoverUpload(e)}
                            className="hidden"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={uploadingCover}
                              onClick={() => coverInputRef.current?.click()}
                              className="inline-flex items-center gap-2 rounded-lg bg-[#0B0B0B] px-3.5 py-2 text-xs font-bold text-white hover:bg-neutral-800 disabled:opacity-50"
                            >
                              {uploadingCover ? (
                                <Loader2 size={13} className="animate-spin text-amber-400" />
                              ) : (
                                <Upload size={13} className="text-amber-400" />
                              )}
                              {uploadingCover ? "Mengupload..." : "Pilih dari Komputer"}
                            </button>
                            {coverImage.trim() && (
                              <button
                                type="button"
                                onClick={() => setCoverImage("")}
                                className="rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-neutral-600 hover:border-red-300 hover:text-red-600"
                              >
                                Hapus Cover
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={coverImage}
                            onChange={(e) => setCoverImage(e.target.value)}
                            placeholder="atau tempel URL gambar cover (https://...)"
                            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-neutral-700">
                        Judul Artikel *
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        placeholder="Contoh: Phase 2 Lineup Z FEST Resmi Diumumkan!"
                        className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-amber-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-neutral-700">
                          Slug URL
                        </label>
                        <div className="flex items-center rounded-lg border border-neutral-300 bg-neutral-50 px-3">
                          <span className="text-xs text-neutral-400">/articles/</span>
                          <input
                            type="text"
                            value={slug}
                            onChange={(e) => {
                              setSlugTouched(true);
                              setSlug(e.target.value);
                            }}
                            placeholder="otomatis-dari-judul"
                            className="w-full bg-transparent py-2.5 pl-1 font-mono text-xs text-neutral-800 outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-bold text-neutral-700">
                          Status Tayang
                        </label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                          className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-amber-500"
                        >
                          <option value="published">Published (Tampil di Website)</option>
                          <option value="draft">Draft (Disembunyikan)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-neutral-700">
                          Kategori
                        </label>
                        <input
                          type="text"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm outline-none focus:border-amber-500"
                        />
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {CATEGORY_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setCategory(preset)}
                              className={`border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                category.toLowerCase() === preset.toLowerCase()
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
                          Nama Penulis
                        </label>
                        <input
                          type="text"
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          placeholder="Z FEST Editorial"
                          className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-neutral-700">
                        Ringkasan / Excerpt (opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={excerpt}
                        onChange={(e) => setExcerpt(e.target.value)}
                        placeholder="Ringkasan singkat yang tampil di kartu artikel (otomatis terisi bila dikosongkan)..."
                        className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-bold text-neutral-700">
                          Isi Artikel *
                        </label>
                        <span className="text-[11px] text-neutral-400">
                          Format: ## Subjudul · - Poin daftar · &gt; Kutipan
                        </span>
                      </div>
                      <textarea
                        rows={10}
                        required
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={"Tulis paragraf pembuka di sini...\n\n## Subjudul Bagian\nIsi penjelasan...\n\n- Poin pertama\n- Poin kedua\n\n> Kutipan penting dari artis atau penyelenggara."}
                        className="w-full rounded-lg border border-neutral-300 px-3.5 py-3 font-mono text-xs leading-6 outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 border-t border-neutral-200 bg-[#faf8f4] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-lg border border-neutral-300 bg-white py-3 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingCover}
                  className="flex-1 rounded-lg bg-amber-400 py-3 text-xs font-black uppercase tracking-wider text-[#0B0B0B] hover:bg-amber-300 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Artikel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
