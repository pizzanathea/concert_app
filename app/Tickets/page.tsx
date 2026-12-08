"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Smartphone } from "lucide-react";
import TicketNav from "@/app/components/Ticket/TicketNav";
import BrandText from "@/app/components/ui/BrandText";
import { fetchAdminEvents, type AdminEvent } from "@/lib/admin-api";

const reasons = [
  {
    title: "Booking Lebih Cepat",
    desc: "Pilih kelas tiket, bayar, dan langsung dapat konfirmasi dalam hitungan menit.",
  },
  {
    title: "QR Code Tiket",
    desc: "Tiket kamu otomatis tersimpan di aplikasi, tinggal scan pas hari-H.",
  },
  {
    title: "Riwayat Pesanan",
    desc: "Semua histori pemesanan kamu tersimpan rapi, gampang dicek kapan aja.",
  },
];

function formatRupiah(val: string | number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
}

export default function TicketsPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void fetchAdminEvents()
      .then((list) => {
        if (mounted) setEvents(list);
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

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <TicketNav />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-6 py-14">
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-600">
            <BrandText text="Z Fest 2026" />
          </span>
          <h1 className="mt-3 text-4xl font-extrabold text-[#0a0500] md:text-5xl">
            Pesan Tiket Lewat Aplikasi Mobile
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-neutral-600 md:text-base">
            Semua transaksi tiket <BrandText text="Z Fest" /> hanya dilakukan lewat aplikasi mobile
            resmi kami. Cek jadwal &amp; harga tiket terbaru di bawah ini, lalu lakukan pemesanan di
            aplikasi mobile.
          </p>
        </div>

        <div className="mx-auto mt-10 grid w-full max-w-4xl gap-5 md:grid-cols-3">
          {reasons.map((reason) => (
            <div
              key={reason.title}
              className="rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-sm"
            >
              <h3 className="text-lg font-bold text-amber-600">{reason.title}</h3>
              <p className="mt-2 text-sm text-neutral-600">{reason.desc}</p>
            </div>
          ))}
        </div>

        {/* Daftar Konser & Harga Kategori Live dari Database */}
        <section className="mt-14 w-full max-w-4xl">
          <div className="mb-5 flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
                Jadwal &amp; Harga Resmi
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-neutral-900">
                Konser Tersedia
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              <Smartphone size={14} />
              Order via Mobile App
            </span>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center text-sm text-neutral-500">
              Memuat informasi konser terbaru...
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center text-sm text-neutral-500">
              Belum ada konser yang dipublikasikan saat ini.
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <h3 className="text-xl font-extrabold text-neutral-900">{ev.title}</h3>
                    <span
                      className={`self-start rounded-full px-3 py-1 text-xs font-bold uppercase ${
                        ev.sales_status === "open"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-neutral-200 text-neutral-600"
                      }`}
                    >
                      {ev.sales_status === "open" ? "Penjualan Dibuka" : ev.sales_status}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-neutral-600">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={14} className="text-amber-600" />
                      {ev.event_date.slice(0, 10)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} className="text-amber-600" />
                      {ev.location}
                    </span>
                  </div>

                  {ev.ticket_categories && ev.ticket_categories.length > 0 && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                      {ev.ticket_categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5"
                        >
                          <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                            {cat.name}
                          </div>
                          <div className="mt-1 text-base font-extrabold text-neutral-900">
                            {formatRupiah(cat.price)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-neutral-500">
                            Kuota: {cat.quota} tiket
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="shrink-0 bg-[#0a0500]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 text-xs text-white/60 lg:px-10">
          <div className="flex items-center gap-4">
            <span className="text-lg font-extrabold tracking-tight text-white">
              <span className="text-amber-400">Z</span>
              <span className="text-amber-400">FEST</span>
            </span>
            <span className="hidden sm:inline">
              &copy; 2026 <BrandText text="Z Fest" tone="on-dark" />. All Rights Reserved
            </span>
          </div>
          <Link href="/terms" className="text-amber-400 hover:underline">
            Terms and Conditions
          </Link>
        </div>
      </footer>
    </div>
  );
}
