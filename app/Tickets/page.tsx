"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  MapPin,
  QrCode,
  Smartphone,
  Sparkles,
  Ticket,
} from "lucide-react";
import Navbar from "@/app/components/layout/Navbar";
import BrandText from "@/app/components/ui/BrandText";
import ScrambledText from "@/app/components/ui/ScrambledText";
import { fetchAdminEvents, type AdminEvent } from "@/lib/admin-api";

const WEEKDAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const bookingSteps = [
  {
    num: "01",
    icon: Sparkles,
    title: "Pilih Zona & Kursi 2D",
    desc: "Buka aplikasi mobile Z FEST, pilih konser favoritmu, lalu tap kursi langsung di peta panggung 2D interaktif.",
  },
  {
    num: "02",
    icon: CreditCard,
    title: "Bayar Instan via Midtrans",
    desc: "Selesaikan pembayaran lewat QRIS, GoPay, Virtual Account (BCA/BRI/BNI/Mandiri), atau e-wallet lainnya.",
  },
  {
    num: "03",
    icon: QrCode,
    title: "E-Ticket QR Langsung Terbit",
    desc: "Tiket digital lengkap dengan nomor kursi dan QR Code otomatis muncul di aplikasi—tinggal scan di pintu masuk.",
  },
];

function formatRupiah(val: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
}

function formatEventDay(isoDate: string) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return { weekday: "CONCERT", date: isoDate.slice(0, 10), year: "" };
  }
  return {
    weekday: WEEKDAYS[d.getUTCDay()] ?? "CONCERT",
    date: `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()] ?? ""}`,
    year: String(d.getUTCFullYear()),
  };
}

export default function TicketsPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [activeEventId, setActiveEventId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const { scrollY } = useScroll();
  const backgroundTextX = useTransform(scrollY, [0, 1100], [0, -420]);

  useEffect(() => {
    let mounted = true;
    void fetchAdminEvents()
      .then((list) => {
        if (!mounted) return;
        setEvents(list);
        if (list.length > 0) {
          setActiveEventId(list[0].id);
        }
      })
      .catch(() => {
        if (mounted) setEvents([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentEvent =
    events.find((ev) => ev.id === activeEventId) ?? (events.length > 0 ? events[0] : null);
  const currentDay = currentEvent ? formatEventDay(currentEvent.event_date) : null;
  const currentCategories = currentEvent?.ticket_categories ?? [];

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7f5f0] text-black">
      <Navbar />

      <main>
        {/* Cinematic Dark Editorial Hero — matches Lineup & Info */}
        <section className="relative isolate flex min-h-[calc(100svh+10rem)] flex-col justify-start overflow-hidden bg-[#080706] px-6 pb-16 pt-36 text-white md:min-h-[calc(100svh+14rem)] md:px-10 md:pb-24 md:pt-44 lg:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_38%,rgba(245,158,11,0.22),transparent_36%),radial-gradient(ellipse_at_12%_90%,rgba(180,83,9,0.16),transparent_42%),linear-gradient(115deg,#080706_25%,#120d07_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 top-[18%] h-72 w-72 rounded-full bg-amber-300/[0.08] blur-[90px] md:right-[12%] md:top-[10%] md:h-[28rem] md:w-[28rem]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 top-[33%] h-32 w-56 rotate-[-28deg] rounded-[45%] bg-orange-500/[0.12] blur-[55px] md:right-[17%] md:top-[27%] md:h-52 md:w-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[20rem] bg-[linear-gradient(to_bottom,transparent_0%,rgba(8,7,6,0.14)_18%,rgba(247,245,240,0.6)_72%,#f7f5f0_100%)] md:h-[26rem]"
          />
          <motion.div
            aria-hidden="true"
            style={{ x: backgroundTextX }}
            className="pointer-events-none absolute left-[-24%] top-[22%] z-0 w-max whitespace-nowrap text-[24vw] font-black uppercase leading-none tracking-[-0.09em] text-white/[0.055] md:top-[19%] md:text-[19vw]"
          >
            TICKET PASSES&nbsp;&nbsp;&nbsp;TICKET PASSES
          </motion.div>

          <div className="relative z-10 mx-auto w-full max-w-7xl">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-8 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.35em] text-amber-300"
            >
              <span className="h-px w-8 bg-amber-300" />
              <BrandText text="Z FEST" tone="on-dark" />
              <span>/ OFFICIAL PASSES</span>
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 42 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-w-5xl text-[18vw] font-black uppercase leading-[0.77] tracking-[-0.085em] sm:text-[15vw] md:text-[12.5vw] lg:text-[10.5vw]"
            >
              FESTIVAL
              <br />
              <span className="ml-[8vw] text-amber-400">TICKETS.</span>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mt-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
            >
              <p className="max-w-md text-sm leading-7 text-white/60 md:text-base">
                Lihat jadwal konser, kategori kursi, dan harga resmi secara live. Pembelian tiket,
                pemilihan kursi 2D, dan E-Ticket QR tersedia eksklusif di aplikasi mobile{" "}
                <BrandText text="Z Fest" tone="on-dark" />.
              </p>

              <a
                href="#passes"
                className="group inline-flex items-center gap-3 self-start rounded-full border border-amber-400/40 bg-amber-400/10 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300 transition-all hover:bg-amber-400 hover:text-black sm:self-auto"
              >
                <Smartphone size={14} />
                Explore Passes
                <ArrowUpRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </a>
            </motion.div>
          </div>
        </section>

        {/* Live Concert & Ticket Category Showcase */}
        <section id="passes" className="px-6 py-16 md:px-10 md:py-24 lg:px-16 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.3em] text-amber-700">
                  Live Schedule &amp; Pricing
                </p>
                <h2 className="text-3xl font-semibold uppercase tracking-[-0.06em] md:text-5xl">
                  Choose a concert.
                </h2>
              </div>
              <span className="inline-flex items-center gap-2 self-start rounded-full border border-black/10 bg-white/80 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700 sm:self-auto">
                <Smartphone size={13} />
                Order Exclusive in Mobile App
              </span>
            </div>

            {loading ? (
              <div className="rounded-2xl bg-white/70 px-6 py-16 text-center text-sm text-black/50">
                Memuat jadwal konser &amp; harga tiket terbaru...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl bg-white/70 px-6 py-16 text-center text-sm text-black/50">
                Belum ada konser yang dipublikasikan saat ini.
              </div>
            ) : (
              <>
                {/* Concert Selector Grid */}
                <div
                  role="group"
                  aria-label="Choose a concert"
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4"
                >
                  {events.map((ev) => {
                    const isActive = currentEvent?.id === ev.id;
                    const day = formatEventDay(ev.event_date);
                    const isOpen = ev.sales_status === "open";

                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setActiveEventId(ev.id)}
                        aria-pressed={isActive}
                        className={`group relative min-h-36 overflow-hidden rounded-2xl px-6 py-6 text-left transition-all duration-300 ${
                          isActive
                            ? "bg-black text-white shadow-[0_18px_45px_rgba(0,0,0,0.16)]"
                            : "bg-white/75 text-black/60 hover:-translate-y-1 hover:bg-white hover:text-black"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-[0.26em] ${
                              isActive ? "text-amber-300" : "text-black/40"
                            }`}
                          >
                            {day.weekday} · {day.year}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] ${
                              isOpen
                                ? isActive
                                  ? "bg-emerald-400/20 text-emerald-300"
                                  : "bg-emerald-100 text-emerald-800"
                                : isActive
                                  ? "bg-white/10 text-white/60"
                                  : "bg-black/5 text-black/45"
                            }`}
                          >
                            {isOpen ? "On Sale" : ev.sales_status.replace("_", " ")}
                          </span>
                        </div>

                        <span className="mt-3 block text-3xl font-black tracking-[-0.06em] sm:text-4xl">
                          {day.date}
                        </span>
                        <span
                          className={`mt-2 block truncate text-sm font-bold ${
                            isActive ? "text-white" : "text-black/80"
                          }`}
                        >
                          {ev.title}
                        </span>
                        <span
                          className={`mt-1 flex items-center gap-1.5 truncate text-xs ${
                            isActive ? "text-white/55" : "text-black/45"
                          }`}
                        >
                          <MapPin size={12} className="shrink-0 text-amber-500" />
                          {ev.location}
                        </span>

                        {isActive && (
                          <motion.span
                            layoutId="tickets-active-event"
                            className="pointer-events-none absolute -bottom-10 -right-8 h-28 w-28 rounded-full bg-amber-400/25 blur-2xl"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Concert Details & Pass Rows */}
                {currentEvent && currentDay ? (
                  <motion.div
                    key={currentEvent.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-10"
                  >
                    <div className="mb-4 flex flex-col justify-between gap-2 border-b border-black/10 pb-4 sm:flex-row sm:items-center">
                      <div className="flex flex-wrap items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-black/50">
                        <span className="inline-flex items-center gap-1.5 text-black">
                          <CalendarDays size={13} className="text-amber-600" />
                          {currentDay.weekday} · {currentDay.date} {currentDay.year}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={13} className="text-amber-600" />
                          {currentEvent.location}
                        </span>
                      </div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-black/45">
                        {String(currentCategories.length).padStart(2, "0")} PASS TIER
                        {currentCategories.length === 1 ? "" : "S"}
                      </p>
                    </div>

                    {currentCategories.length === 0 ? (
                      <div className="rounded-2xl bg-white/75 px-6 py-12 text-center text-sm text-black/50">
                        Kategori tiket untuk konser ini sedang disiapkan.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {currentCategories.map((cat, index) => (
                          <motion.div
                            key={cat.id}
                            initial={{ opacity: 0, x: -16 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.07, duration: 0.35 }}
                            className={`group relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl px-6 py-7 transition-all sm:flex-row sm:items-center sm:px-10 sm:py-9 ${
                              index % 2 === 0 ? "bg-white/80" : "bg-[#efebe2]"
                            }`}
                          >
                            <div className="relative z-10 flex items-start gap-5 sm:items-center sm:gap-8">
                              <span className="w-8 shrink-0 pt-1 text-xs font-semibold tracking-[0.2em] text-amber-700 sm:pt-0">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <div>
                                <h3 className="text-[clamp(1.75rem,4.5vw,3.4rem)] font-black uppercase leading-[0.95] tracking-[-0.06em] transition-transform duration-300 group-hover:translate-x-1.5">
                                  <ScrambledText
                                    className="inline-block"
                                    effect="scramble"
                                    radius={100}
                                    strength={1}
                                    trail={0.25}
                                    duration={0.35}
                                    speed={1}
                                    scrambleChars=".:"
                                    scrambleColor="#d97706"
                                    clickBurst
                                    intro
                                  >
                                    {cat.name}
                                  </ScrambledText>
                                </h3>
                                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-black/55">
                                  <span className="inline-flex items-center gap-1.5 font-medium">
                                    <Ticket size={13} className="text-amber-600" />
                                    Kuota {cat.quota.toLocaleString("id-ID")} kursi
                                  </span>
                                  <span>·</span>
                                  <span>Termasuk E-Ticket QR &amp; Pilih Kursi 2D</span>
                                </div>
                              </div>
                            </div>

                            <div className="relative z-10 flex flex-row items-center justify-between gap-4 border-t border-black/10 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                              <div className="text-left sm:text-right">
                                <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-black/40">
                                  Official Price
                                </span>
                                <span className="text-2xl font-black tracking-[-0.04em] text-black sm:text-3xl">
                                  {formatRupiah(cat.price)}
                                </span>
                              </div>
                              <a
                                href={`zfest://event/${currentEvent.id}`}
                                className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400 transition-all hover:bg-amber-400 hover:text-black"
                              >
                                <Smartphone size={12} />
                                Book in App
                                <ArrowUpRight size={13} />
                              </a>
                            </div>

                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute -right-10 top-1/2 h-40 w-56 -translate-y-1/2 rounded-[45%] blur-[55px] ${
                                index % 2 === 0 ? "bg-amber-300/20" : "bg-orange-400/15"
                              }`}
                            />
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ) : null}
              </>
            )}
          </div>
        </section>

        {/* Dark Contrast Editorial Band: How Mobile Booking Works */}
        <section className="relative overflow-hidden bg-[#080706] px-6 py-20 text-white md:px-10 md:py-28 lg:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(245,158,11,0.14),transparent_40%),radial-gradient(ellipse_at_85%_80%,rgba(234,88,12,0.12),transparent_40%)]"
          />

          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="mb-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-300">
                  <span className="h-px w-8 bg-amber-300" />
                  MOBILE APP EXPERIENCE
                </p>
                <h2 className="text-3xl font-black uppercase leading-[0.95] tracking-[-0.05em] sm:text-5xl">
                  BOOK IN THREE
                  <br />
                  <span className="text-amber-400">SIMPLE STEPS.</span>
                </h2>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="zfest://"
                  className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-[11px] font-extrabold uppercase tracking-[0.2em] text-black transition-colors hover:bg-amber-300"
                >
                  <Smartphone size={14} />
                  Open Z FEST App
                </a>
                <Link
                  href="/lineup"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white transition-colors hover:border-amber-400 hover:text-amber-300"
                >
                  View Lineup
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {bookingSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="group rounded-2xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-sm transition-colors hover:border-amber-400/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold tracking-[0.25em] text-amber-400">
                        {step.num}
                      </span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                        <Icon size={18} />
                      </div>
                    </div>
                    <h3 className="mt-6 text-xl font-extrabold tracking-tight text-white">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-white/55">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#080706]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-6 text-xs text-white/55 md:px-10 lg:px-16">
          <div className="flex items-center gap-4">
            <span className="text-lg font-extrabold tracking-tight text-white">
              <span className="text-amber-400">Z</span>
              <span className="text-amber-400">FEST</span>
            </span>
            <span className="hidden sm:inline">
              &copy; 2026 <BrandText text="Z Fest" tone="on-dark" />. All Rights Reserved
            </span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/info" className="text-amber-400 transition-colors hover:underline">
              Festival Info
            </Link>
            <Link href="/faq" className="text-white/60 transition-colors hover:text-amber-400">
              F.A.Q
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
