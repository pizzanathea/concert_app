"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  Search,
  Ticket,
  XCircle,
} from "lucide-react";
import {
  AdminApiError,
  getAdminToken,
  validateAdminTicket,
  type AdminTicketValidationResult,
} from "@/lib/admin-api";

type ScanLogItem = {
  id: string;
  time: string;
  code: string;
  outcome: "checked_in" | "already_used" | "cancelled" | "error";
  message: string;
  eventTitle?: string;
  categoryName?: string;
  seatLabel?: string;
  customerName?: string;
};

export default function AdminCheckInPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const busyRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<AdminTicketValidationResult | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [logs, setLogs] = useState<ScanLogItem[]>([]);

  useEffect(() => {
    if (!getAdminToken()) {
      router.replace("/admin/login");
    }
  }, [router]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const submitCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code || busyRef.current) return;
      busyRef.current = true;
      setSubmitting(true);
      setLastError(null);

      const nowStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      try {
        const result = await validateAdminTicket(code);
        setLastResult(result);
        setManualCode("");
        setLogs((prev) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            time: nowStr,
            code: result.ticket.code,
            outcome: result.outcome,
            message:
              result.outcome === "checked_in"
                ? "VALID · CHECKED IN"
                : result.outcome === "already_used"
                  ? "SUDAH DIGUNAKAN"
                  : "TIKET DIBATALKAN",
            eventTitle: result.ticket.event?.title,
            categoryName: result.ticket.category_name,
            seatLabel: result.ticket.seat_label,
            customerName: result.ticket.customer?.name,
          },
          ...prev.slice(0, 19),
        ]);
      } catch (err) {
        if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
          stopCamera();
          router.replace("/admin/login");
          return;
        }
        const message =
          err instanceof AdminApiError ? err.message : "Gagal memvalidasi kode tiket.";
        setLastResult(null);
        setLastError(message);
        setLogs((prev) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            time: nowStr,
            code,
            outcome: "error",
            message,
          },
          ...prev.slice(0, 19),
        ]);
      } finally {
        setSubmitting(false);
        busyRef.current = false;
      }
    },
    [router, stopCamera]
  );

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        if (decoded?.data) {
          const code = decoded.data.trim();
          const now = Date.now();
          if (
            code &&
            (lastScannedRef.current.code !== code || now - lastScannedRef.current.at > 3000)
          ) {
            lastScannedRef.current = { code, at: now };
            void submitCode(code);
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }, [submitCode]);

  const startCamera = async () => {
    setCameraError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung akses kamera. Gunakan input kode manual di sebelah.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setCameraError(
        "Izin kamera ditolak atau webcam tidak ditemukan. Izinkan akses kamera di browser atau gunakan input kode manual."
      );
      stopCamera();
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitCode(manualCode);
  };

  return (
    <div className="space-y-6 px-6 py-8 text-neutral-900 md:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#0B0B0B] p-6 text-white shadow-[0_14px_38px_rgba(11,11,11,0.14)] sm:flex-row sm:items-center md:p-7">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-400">
            Pintu Masuk Konser · Live Gate Scanner
          </span>
          <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white md:text-3xl">
            Check-In &amp; Validasi E-Ticket QR
          </h1>
        </div>
        <button
          onClick={() => (cameraActive ? stopCamera() : void startCamera())}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-black uppercase tracking-wider shadow-sm transition-colors ${
            cameraActive
              ? "border border-red-500/40 bg-red-500/20 text-red-200 hover:bg-red-500 hover:text-white"
              : "bg-amber-400 text-[#0B0B0B] hover:bg-amber-300"
          }`}
        >
          {cameraActive ? <CameraOff size={15} /> : <Camera size={15} />}
          {cameraActive ? "Matikan Kamera" : "Buka Scanner Kamera"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Scanner & Manual Input */}
        <div className="space-y-4 rounded-3xl border border-black/5 bg-white p-6 shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Webcam QR Scanner
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                cameraActive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-neutral-100 text-neutral-500"
              }`}
            >
              {cameraActive ? "Aktif" : "Mati"}
            </span>
          </div>

          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-44 w-44 rounded-2xl border-2 border-amber-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                </div>
              </>
            ) : (
              <div className="px-6 text-center text-neutral-400">
                <QrCode className="mx-auto mb-2 text-amber-400" size={32} />
                <p className="text-xs font-medium">
                  Klik <strong>Buka Scanner Kamera</strong> lalu arahkan QR E-Ticket dari HP customer ke webcam.
                </p>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {cameraError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              {cameraError}
            </div>
          ) : null}

          <form onSubmit={handleManualSubmit} className="border-t border-neutral-100 pt-4">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-600">
              Atau Input Kode Tiket Manual
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Contoh: TKT-XXXX..."
                  className="w-full rounded-xl border border-neutral-300 py-2.5 pl-9 pr-3 font-mono text-sm outline-none focus:border-neutral-900"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !manualCode.trim()}
                className="rounded-xl bg-neutral-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-neutral-800 disabled:opacity-40"
              >
                {submitting ? "Cek..." : "Validasi"}
              </button>
            </div>
          </form>
        </div>

        {/* Validation Result Panel */}
        <div className="space-y-4 rounded-3xl border border-black/5 bg-white p-6 shadow-[0_10px_30px_rgba(10,5,0,0.04)]">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            Hasil Validasi Terakhir
          </span>

          {lastError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <div className="flex items-center gap-3 text-red-700">
                <XCircle size={26} />
                <div>
                  <div className="text-sm font-black uppercase">Tiket Tidak Valid</div>
                  <div className="text-xs">{lastError}</div>
                </div>
              </div>
            </div>
          ) : lastResult ? (
            <div
              className={`rounded-2xl border p-5 ${
                lastResult.outcome === "checked_in"
                  ? "border-emerald-200 bg-emerald-50"
                  : lastResult.outcome === "already_used"
                    ? "border-amber-200 bg-amber-50"
                    : "border-red-200 bg-red-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {lastResult.outcome === "checked_in" ? (
                    <CheckCircle2 size={28} className="text-emerald-600" />
                  ) : lastResult.outcome === "already_used" ? (
                    <AlertTriangle size={28} className="text-amber-600" />
                  ) : (
                    <XCircle size={28} className="text-red-600" />
                  )}
                  <div>
                    <div
                      className={`text-base font-black uppercase ${
                        lastResult.outcome === "checked_in"
                          ? "text-emerald-800"
                          : lastResult.outcome === "already_used"
                            ? "text-amber-800"
                            : "text-red-800"
                      }`}
                    >
                      {lastResult.outcome === "checked_in"
                        ? "VALID · SILAKAN MASUK"
                        : lastResult.outcome === "already_used"
                          ? "DITOLAK · SUDAH DIGUNAKAN"
                          : "DITOLAK · DIBATALKAN"}
                    </div>
                    <div className="font-mono text-xs text-neutral-600">
                      {lastResult.ticket.code}
                    </div>
                  </div>
                </div>

                {lastResult.ticket.seat_label ? (
                  <span className="rounded-full bg-amber-400 px-3 py-1 font-mono text-xs font-black text-neutral-950">
                    SEAT {lastResult.ticket.seat_label}
                  </span>
                ) : null}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-black/10 pt-4 text-xs">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-neutral-500">
                    Konser
                  </span>
                  <strong className="text-neutral-900">
                    {lastResult.ticket.event?.title ?? "-"}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-neutral-500">
                    Kategori
                  </span>
                  <strong className="text-neutral-900">
                    {lastResult.ticket.category_name ?? "-"}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-neutral-500">
                    Pemilik Tiket
                  </span>
                  <strong className="text-neutral-900">
                    {lastResult.ticket.customer?.name ?? "-"}
                  </strong>
                  {lastResult.ticket.customer?.email ? (
                    <span className="block text-[11px] text-neutral-500">
                      {lastResult.ticket.customer.email}
                    </span>
                  ) : null}
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-neutral-500">
                    Kode Order
                  </span>
                  <strong className="font-mono text-neutral-900">
                    {lastResult.ticket.order_code ?? "-"}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 py-14 text-center text-neutral-400">
              <Ticket size={28} className="mb-2" />
              <p className="text-xs font-medium">
                Belum ada tiket yang di-scan pada sesi ini.
              </p>
            </div>
          )}

          {/* Recent Scan Log */}
          {logs.length > 0 ? (
            <div className="pt-2">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Riwayat Scan Sesi Ini
              </span>
              <div className="max-h-56 divide-y divide-neutral-100 overflow-y-auto rounded-xl border border-neutral-200">
                {logs.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-neutral-900">{item.code}</span>
                        {item.seatLabel ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                            {item.seatLabel}
                          </span>
                        ) : null}
                      </div>
                      <div className="truncate text-[11px] text-neutral-500">
                        {item.customerName ? `${item.customerName} · ` : ""}
                        {item.eventTitle ?? item.message}
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          item.outcome === "checked_in"
                            ? "bg-emerald-100 text-emerald-700"
                            : item.outcome === "already_used"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-red-100 text-red-700"
                        }`}
                      >
                        {item.outcome === "checked_in"
                          ? "OK"
                          : item.outcome === "already_used"
                            ? "USED"
                            : "ERR"}
                      </span>
                      <div className="mt-0.5 font-mono text-[10px] text-neutral-400">
                        {item.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
