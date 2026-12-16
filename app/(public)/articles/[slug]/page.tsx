"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Check, Link2 } from "lucide-react";
import BrandText from "@/app/components/ui/BrandText";
import {
  fetchPublicArticleBySlug,
  fetchPublicArticles,
  resolveMediaUrl,
  type Article,
} from "@/lib/admin-api";
import {
  ArticleContentRenderer,
  estimateReadMinutes,
  extractArticleHeadings,
  formatArticleDate,
} from "@/lib/article-content";
import { CONCERT_FALLBACK_IMAGES } from "@/lib/slides";

export default function ArticleDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  const { scrollYProgress } = useScroll();
  const progressScale = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setNotFound(false);

    void Promise.all([
      fetchPublicArticleBySlug(slug),
      fetchPublicArticles().catch(() => [] as Article[]),
    ])
      .then(([detail, all]) => {
        if (!mounted) return;
        setArticle(detail);
        setRelated(all.filter((item) => item.slug !== detail.slug).slice(0, 3));
      })
      .catch(() => {
        if (mounted) {
          setArticle(null);
          setNotFound(true);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const headings = useMemo(
    () => (article ? extractArticleHeadings(article.content) : []),
    [article]
  );

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f5f0] px-6 pt-28 text-xs font-semibold uppercase tracking-[0.22em] text-black/45">
        Loading article...
      </div>
    );
  }

  if (notFound || !article) {
    return (
      <div className="min-h-screen bg-[#f7f5f0] px-6 pb-20 pt-36 text-black">
        <div className="mx-auto max-w-xl border border-black/15 bg-white p-10 text-center">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-amber-700">
            404 · Article Not Found
          </p>
          <h1 className="mt-3 text-2xl font-black tracking-tight">Article not found</h1>
          <p className="mt-2 text-sm text-black/60">
            This story may have been removed or is not published yet.
          </p>
          <Link
            href="/articles"
            className="mt-6 inline-flex items-center gap-2 bg-black px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-amber-400 hover:bg-neutral-800"
          >
            <ArrowLeft size={14} />
            Back to Articles
          </Link>
        </div>
      </div>
    );
  }

  const coverUrl = resolveMediaUrl(article.cover_image) ?? CONCERT_FALLBACK_IMAGES[0];
  const readMinutes = estimateReadMinutes(article.content);
  const formattedDate = formatArticleDate(article.published_at ?? article.created_at);

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-black">
      {/* Subtle Top Reading Progress Bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progressScale }}
        className="fixed inset-x-0 top-0 z-[55] h-[2px] origin-left bg-amber-400"
      />

      {/* Editorial Dark Masthead */}
      <header className="relative isolate overflow-hidden bg-[#080706] px-6 pb-14 pt-32 text-white md:px-10 md:pb-16 md:pt-36 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_82%_24%,rgba(245,158,11,0.18),transparent_42%),radial-gradient(ellipse_at_10%_95%,rgba(180,83,9,0.14),transparent_44%),linear-gradient(135deg,#080706_30%,#130d07_100%)]"
        />

        <div className="mx-auto max-w-6xl">
          {/* Top Breadcrumb Rule */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
            <Link
              href="/articles"
              className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-white/65 transition-colors hover:text-amber-400"
            >
              <ArrowLeft size={14} />
              All Articles
            </Link>

            <div className="flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-amber-300">
              <BrandText text="Z FEST" tone="on-dark" />
              <span className="text-white/25">/</span>
              <span>{article.category}</span>
            </div>
          </div>

          {/* Display Title & Standfirst */}
          <div className="mt-10 max-w-4xl md:mt-12">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="text-3xl font-black leading-[1.03] tracking-[-0.035em] text-white sm:text-5xl md:text-[56px]"
            >
              {article.title}
            </motion.h1>

            {article.excerpt && (
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.55 }}
                className="mt-6 max-w-3xl text-base leading-relaxed text-white/65 md:text-lg md:leading-8"
              >
                {article.excerpt}
              </motion.p>
            )}
          </div>

          {/* Structured Editorial Metadata Grid */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/15 pt-6 sm:grid-cols-4">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                Written By
              </span>
              <span className="mt-1 block text-xs font-bold text-white md:text-sm">
                {article.author_name}
              </span>
            </div>

            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                Published
              </span>
              <span className="mt-1 block text-xs font-bold text-white md:text-sm">
                {formattedDate}
              </span>
            </div>

            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                Category
              </span>
              <span className="mt-1 block text-xs font-bold text-amber-400 md:text-sm">
                {article.category}
              </span>
            </div>

            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
                Reading Time
              </span>
              <span className="mt-1 block text-xs font-bold text-white md:text-sm">
                {readMinutes} min read
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Framed Editorial Cover Image */}
      <div className="px-6 pt-10 md:px-10 md:pt-12 lg:px-16">
        <div className="mx-auto max-w-6xl">
          <figure className="overflow-hidden border border-black/15 bg-black">
            <div className="aspect-[21/10] w-full overflow-hidden sm:aspect-[16/8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt={article.title}
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="flex items-center justify-between border-t border-white/10 bg-[#0B0B0B] px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
              <span>Z FEST EDITORIAL ARCHIVE</span>
              <span className="text-amber-400/80">{article.category}</span>
            </figcaption>
          </figure>
        </div>
      </div>

      {/* 2-Column Editorial Magazine Reading Body */}
      <article className="px-6 py-12 md:px-10 md:py-16 lg:px-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Sticky Editorial Sidebar */}
          <aside className="order-2 lg:order-1 lg:col-span-3">
            <div className="space-y-8 lg:sticky lg:top-28">
              {headings.length > 0 && (
                <div className="border-t border-black/20 pt-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-black/45">
                    In This Story
                  </p>
                  <nav className="mt-4 space-y-3" aria-label="Article sections">
                    {headings.map((h) => (
                      <a
                        key={h.id}
                        href={`#${h.id}`}
                        className="group flex items-start gap-2.5 text-xs leading-snug text-black/65 transition-colors hover:text-black"
                      >
                        <span className="font-mono text-[10px] font-bold text-amber-700">
                          {h.number}
                        </span>
                        <span className="font-semibold group-hover:underline">{h.text}</span>
                      </a>
                    ))}
                  </nav>
                </div>
              )}

              <div className="border-t border-black/20 pt-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-black/45">
                  Share Story
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-black/20 bg-white px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-black transition-colors hover:border-black hover:bg-black hover:text-amber-400"
                >
                  {copied ? (
                    <>
                      <Check size={13} />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Link2 size={13} />
                      Copy Article Link
                    </>
                  )}
                </button>
              </div>

              <div className="border border-black/15 bg-[#0B0B0B] p-5 text-white">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400">
                  Z FEST 2026
                </p>
                <p className="mt-2 text-sm font-extrabold leading-snug">
                  Ready for the stadium experience?
                </p>
                <p className="mt-1.5 text-xs leading-5 text-white/60">
                  Explore live artists and reserve your seat via the Z FEST app.
                </p>
                <Link
                  href="/Tickets"
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 bg-amber-400 px-3 py-2.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#0B0B0B] transition-colors hover:bg-amber-300"
                >
                  Explore Tickets
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Story Column */}
          <div className="order-1 lg:order-2 lg:col-span-8 lg:col-start-5">
            <ArticleContentRenderer content={article.content} editorial />

            {/* Editorial Closing Bar */}
            <div className="mt-14 border-t-2 border-black pt-7">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-black/45">
                    End of Article
                  </span>
                  <p className="mt-1 text-sm font-bold text-black">
                    {article.author_name} · {formattedDate}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/articles"
                    className="inline-flex items-center gap-2 border border-black/25 bg-white px-4 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-black transition-colors hover:border-black"
                  >
                    <ArrowLeft size={13} />
                    All Articles
                  </Link>
                  <Link
                    href="/lineup"
                    className="inline-flex items-center gap-2 bg-[#0B0B0B] px-5 py-3 text-[11px] font-black uppercase tracking-[0.16em] text-amber-400 transition-colors hover:bg-neutral-800"
                  >
                    Artists Lineup
                    <ArrowUpRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Related Stories */}
      {related.length > 0 && (
        <section className="border-t border-black/15 bg-[#efebe2] px-6 py-16 md:px-10 lg:px-16">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 flex flex-col justify-between gap-3 border-b border-black/15 pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-amber-700">
                  Keep Reading
                </p>
                <h2 className="mt-1 text-3xl font-black uppercase tracking-[-0.04em] md:text-4xl">
                  More from Z FEST
                </h2>
              </div>
              <Link
                href="/articles"
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.18em] text-black/65 transition-colors hover:text-black"
              >
                View All Articles
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {related.map((item, idx) => (
                <Link
                  key={item.id}
                  href={`/articles/${item.slug}`}
                  className="group flex flex-col overflow-hidden border border-black/15 bg-white transition-colors hover:border-black"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        resolveMediaUrl(item.cover_image) ??
                        CONCERT_FALLBACK_IMAGES[(idx + 2) % CONCERT_FALLBACK_IMAGES.length]
                      }
                      alt={item.title}
                      className="h-full w-full object-cover grayscale transition-all duration-500 group-hover:scale-[1.04] group-hover:grayscale-0"
                    />
                    <span className="absolute left-4 top-4 bg-[#0B0B0B] px-2.5 py-1 font-mono text-[10px] font-bold text-amber-400">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                        {item.category}
                      </span>
                      <h3 className="mt-2 text-base font-black leading-snug text-black transition-colors group-hover:text-amber-700">
                        {item.title}
                      </h3>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-black/10 pt-3 font-mono text-[10px] uppercase tracking-[0.15em] text-black/45">
                      <span>{formatArticleDate(item.published_at ?? item.created_at)}</span>
                      <ArrowUpRight
                        size={13}
                        className="text-black/40 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-black"
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
