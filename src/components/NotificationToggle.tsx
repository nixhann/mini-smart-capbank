"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Loader2,
  Send,
  Smartphone,
  AlertTriangle,
} from "lucide-react";

const VAPID_PUBLIC_KEY = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").trim();

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

type PushSupportState =
  | "checking"
  | "ios_browser"
  | "unsupported"
  | "denied"
  | "ready";

export function NotificationToggle() {
  const [supportState, setSupportState] = useState<PushSupportState>("checking");
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState<"subscribing" | "testing" | "unsubscribing" | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function initPushState() {
      if (typeof window === "undefined") return;

      // Deteksi iOS Safari di tab browser biasa (bukan standalone Home Screen)
      if (isIosDevice() && !isStandaloneMode()) {
        if (active) setSupportState("ios_browser");
        return;
      }

      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;

      if (!supported) {
        if (active) setSupportState("unsupported");
        return;
      }

      if (Notification.permission === "denied") {
        if (active) setSupportState("denied");
        return;
      }

      try {
        // Daftarkan service worker ringan lebih awal agar ready saat user klik aktifkan
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        if (!active) return;

        if (existing && Notification.permission === "granted") {
          setSubscription(existing);
        }
        setSupportState("ready");
      } catch (err) {
        console.error("Gagal menyiapkan service worker:", err);
        if (active) setSupportState("ready");
      }
    }

    initPushState();
    return () => {
      active = false;
    };
  }, []);

  const handleEnableNotifications = async () => {
    setFeedback(null);

    // WAJIB: panggil Notification.requestPermission() sebagai aksi async PERTAMA
    // di handler klik agar izin tidak ditolak diam-diam di iOS Safari.
    const permission = await Notification.requestPermission();

    if (permission === "denied") {
      setSupportState("denied");
      return;
    }

    if (permission !== "granted") {
      setFeedback({
        type: "error",
        text: "Izin notifikasi belum diberikan.",
      });
      return;
    }

    if (!VAPID_PUBLIC_KEY) {
      setFeedback({
        type: "error",
        text: "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum diatur di environment variable.",
      });
      return;
    }

    setBusy("subscribing");
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const reg = await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Gagal menyimpan subscription notifikasi.");
      }

      setSubscription(sub);
      setSupportState("ready");
      setFeedback({
        type: "success",
        text: "Notifikasi berhasil diaktifkan di perangkat ini.",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengaktifkan notifikasi.";
      setFeedback({ type: "error", text: message });
    } finally {
      setBusy(null);
    }
  };

  const handleTestNotification = async () => {
    if (!subscription) return;
    setFeedback(null);
    setBusy("testing");

    try {
      const res = await fetch("/api/notify-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Gagal mengirim notifikasi tes.");
      }

      setFeedback({
        type: "success",
        text: "Notifikasi tes dikirim ke perangkat ini.",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal mengirim notifikasi tes.";
      setFeedback({ type: "error", text: message });
    } finally {
      setBusy(null);
    }
  };

  const handleDisableNotifications = async () => {
    if (!subscription) return;
    setFeedback(null);
    setBusy("unsubscribing");

    try {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe().catch(() => false);

      await fetch("/api/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });

      setSubscription(null);
      setFeedback({
        type: "success",
        text: "Notifikasi di perangkat ini telah dinonaktifkan.",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menonaktifkan notifikasi.";
      setFeedback({ type: "error", text: message });
    } finally {
      setBusy(null);
    }
  };

  if (supportState === "checking" || supportState === "unsupported") {
    return null;
  }

  return (
    <section
      aria-label="Pengaturan Notifikasi Push"
      className="industrial-card rounded-2xl px-4 py-3"
    >
      {supportState === "ios_browser" && (
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-amber-200">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            Di iPhone, tambahkan ke Layar Utama dulu lalu buka lewat ikon{" "}
            <span className="font-semibold text-amber-100">CapBank</span> untuk
            mengaktifkan notifikasi.
          </p>
        </div>
      )}

      {supportState === "denied" && (
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-rose-200">
          <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>
            Izin notifikasi ditolak. Buka{" "}
            <span className="font-semibold text-rose-100">
              Pengaturan HP / browser
            </span>{" "}
            lalu izinkan notifikasi untuk situs ini.
          </p>
        </div>
      )}

      {supportState === "ready" && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                subscription
                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-900/90 text-slate-300"
              }`}
            >
              {subscription ? (
                <BellRing className="h-4 w-4" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 sm:text-sm">
                {subscription ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>Notifikasi Aktif</span>
                  </>
                ) : (
                  <span>Notifikasi Peringatan Push</span>
                )}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {subscription
                  ? "Peringatan tetap masuk walau aplikasi ditutup."
                  : "Terima alert gangguan langsung di layar HP."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:shrink-0">
            {subscription ? (
              <>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  disabled={busy !== null}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                >
                  {busy === "testing" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Tes Notif</span>
                </button>
                <button
                  type="button"
                  onClick={handleDisableNotifications}
                  disabled={busy !== null}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
                >
                  {busy === "unsubscribing" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BellOff className="h-3.5 w-3.5" />
                  )}
                  <span>Nonaktifkan</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleEnableNotifications}
                disabled={busy !== null}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {busy === "subscribing" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bell className="h-3.5 w-3.5" />
                )}
                <span>Aktifkan Notifikasi</span>
              </button>
            )}
          </div>
        </div>
      )}

      {feedback && (
        <p
          role="status"
          className={`mt-2 flex items-center gap-1.5 text-[11px] ${
            feedback.type === "success" ? "text-emerald-300" : "text-rose-300"
          }`}
        >
          {feedback.type === "error" && (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </p>
      )}
    </section>
  );
}
