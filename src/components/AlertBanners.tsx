"use client";

import { AlertTriangle, PlugZap, ShieldAlert, Wrench } from "lucide-react";
import type { CapBankRealtime } from "@/lib/types";

interface AlertBannersProps {
  realtime: CapBankRealtime | null;
  firebaseReady: boolean;
  missingEnvVars: string[];
  error: string | null;
}

export function AlertBanners({
  realtime,
  firebaseReady,
  missingEnvVars,
  error,
}: AlertBannersProps) {
  const showPzemError = realtime !== null && realtime.pzem_valid === false;
  const showLowPfWarning =
    realtime !== null &&
    realtime.pzem_valid === true &&
    realtime.daya >= 10 &&
    realtime.pf > 0 &&
    realtime.pf < 0.85;

  if (firebaseReady && !error && !showPzemError && !showLowPfWarning) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2.5">
      {!firebaseReady && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#F2D79B] bg-[#FDF3DF] p-3.5 text-[#B87D14] shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F7E4BA] text-[#B87D14]">
            <Wrench className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <p className="font-semibold text-[#92610E]">
              Konfigurasi Firebase belum lengkap
            </p>
            <p className="mt-0.5 text-[#92610E]">
              Salin file <code className="rounded bg-[#F7E4BA] px-1 py-0.5 font-mono text-[11px] text-[#92610E]">.env.example</code> menjadi{" "}
              <code className="rounded bg-[#F7E4BA] px-1 py-0.5 font-mono text-[11px] text-[#92610E]">.env.local</code> dan isi kredensial Firebase Realtime Database.
            </p>
            {missingEnvVars.length > 0 && (
              <p className="mt-1.5 break-all font-mono text-[11px] text-[#B87D14]">
                Belum diisi: {missingEnvVars.join(", ")}
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#EFC6BC] bg-[#FBECE8] p-3.5 text-[#B84A2F] shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F5D6CE] text-[#B84A2F]">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <p className="font-semibold text-[#B84A2F]">Koneksi Data Bermasalah</p>
            <p className="mt-0.5 text-[#B84A2F]">{error}</p>
          </div>
        </div>
      )}

      {showPzemError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[#EFC6BC] bg-[#FBECE8] p-3.5 text-[#B84A2F] shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EFC6BC] bg-[#F5D6CE] text-[#B84A2F]">
            <PlugZap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-[#B84A2F]">
              PZEM ERROR! Periksa kabel/sensor
            </p>
            <p className="text-xs text-[#B84A2F]">
              Sensor PZEM-004T tidak mengirim pembacaan valid ke ESP32.
            </p>
          </div>
        </div>
      )}

      {showLowPfWarning && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[#F2D79B] bg-[#FDF3DF] p-3.5 text-[#92610E] shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F2D79B] bg-[#F7E4BA] text-[#B87D14]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-[#92610E]">
              Faktor Daya Rendah (PF &lt; 0.85)
            </p>
            <p className="text-xs text-[#92610E]">
              Nilai PF saat ini{" "}
              <span className="font-mono font-semibold text-[#1E293B]">
                {realtime.pf.toFixed(2)}
              </span>{" "}
              pada beban{" "}
              <span className="font-mono font-semibold text-[#1E293B]">
                {realtime.daya.toFixed(1)} W
              </span>
              . Perlu kompensasi kapasitor bank.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
