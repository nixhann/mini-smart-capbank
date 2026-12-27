"use client";

import { Activity, CheckCircle2, Gauge, Layers } from "lucide-react";
import { formatNumber, getStatusMeta } from "@/lib/format";
import type { CapBankRealtime } from "@/lib/types";

interface PowerFactorCardProps {
  realtime: CapBankRealtime | null;
  loading: boolean;
}

export function PowerFactorCard({ realtime, loading }: PowerFactorCardProps) {
  const pf = realtime?.pf ?? 0;
  const pfHitung = realtime?.pf_hitung ?? 0;
  const clampedPf = Math.max(0, Math.min(1, Number.isFinite(pf) ? pf : 0));
  const progressPct = clampedPf * 100;

  const isValid = realtime?.pzem_valid ?? false;
  const isOptimalRange = isValid && pf >= 0.95 && pf <= 1.0;
  const isLowPf = isValid && pf > 0 && pf < 0.85;

  const barColorClass = !realtime
    ? "bg-slate-400"
    : !isValid
      ? "bg-red-600"
      : isOptimalRange
        ? "bg-blue-700"
        : isLowPf
          ? "bg-amber-600"
          : "bg-blue-600";

  const valueColorClass = !realtime
    ? "text-slate-500"
    : !isValid
      ? "text-red-700"
      : isOptimalRange
        ? "text-blue-700"
        : isLowPf
          ? "text-amber-700"
          : "text-slate-900";

  const statusMeta = realtime ? getStatusMeta(realtime.status) : null;

  return (
    <section className="industrial-card relative overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="relative flex flex-col gap-5">
        {/* Top Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-blue-100 text-blue-700">
              <Gauge className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">
                Power Factor (Cos φ)
              </h2>
              <p className="text-[11px] text-slate-600">
                Target kompensasi: <span className="font-mono font-semibold text-blue-800">0.95 – 1.00</span>
              </p>
            </div>
          </div>

          {statusMeta ? (
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wider ${statusMeta.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
              {statusMeta.label}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-600">
              {loading ? "MEMUAT..." : "NO DATA"}
            </span>
          )}
        </div>

        {/* Main PF Readout */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-baseline gap-3">
            <span
              className={`font-mono text-6xl font-bold leading-none tracking-tight tabular-nums sm:text-7xl ${valueColorClass}`}
            >
              {realtime ? formatNumber(pf, 2) : "--"}
            </span>
            {isOptimalRange && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-blue-700" />
                Target
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
            <div className="rounded-2xl border border-slate-300 bg-slate-200 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                <Activity className="h-3 w-3 text-blue-700" />
                PF Hitung
              </div>
              <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900 sm:text-lg">
                {realtime ? formatNumber(pfHitung, 3) : "---"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-300 bg-slate-200 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                <Layers className="h-3 w-3 text-blue-700" />
                SSR Aktif
              </div>
              <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900 sm:text-lg">
                {realtime ? `${realtime.jumlah_ssr} / 5` : "- / 5"}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bar Toward 0.95 - 1.00 Target Zone */}
        <div className="space-y-2">
          <div className="relative h-4 w-full overflow-hidden rounded-full border border-slate-400/50 bg-slate-300 p-0.5">
            {/* Target zone highlight 0.95 - 1.00 */}
            <div
              className="pointer-events-none absolute inset-y-0 right-0 z-0 w-[5%] bg-blue-700/20"
              title="Zona Target 0.95 - 1.00"
            />
            {/* Reference tick 0.85 */}
            <div
              className="pointer-events-none absolute inset-y-0 left-[85%] z-20 w-[2px] bg-amber-600"
              aria-hidden="true"
            />
            {/* Reference tick 0.95 */}
            <div
              className="pointer-events-none absolute inset-y-0 left-[95%] z-20 w-[2px] bg-blue-700"
              aria-hidden="true"
            />
            {/* Actual bar */}
            <div
              className={`relative z-10 h-full rounded-full transition-all duration-500 ease-out ${barColorClass}`}
              style={{ width: `${Math.max(progressPct, realtime ? 2 : 0)}%` }}
            />
          </div>

          <div className="relative flex items-center justify-between font-mono text-[10px] text-slate-600">
            <span>0.00</span>
            <span className="hidden text-slate-600 sm:inline">0.50</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-medium text-amber-600">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-600" />
                0.85 Min
              </span>
              <span className="flex items-center gap-1 font-semibold text-blue-800">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-700" />
                0.95–1.00 Target
              </span>
            </div>
          </div>
        </div>

        {/* Status Note + Compact Step Bar */}
        <div className="flex flex-col gap-2 border-t border-slate-300 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">
            {statusMeta
              ? statusMeta.description
              : "Menunggu data real-time dari /capacitor_bank/realtime."}
          </p>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3, 4].map((index) => {
              const isOn = realtime?.ssr?.[index] === 1;
              return (
                <span
                  key={index}
                  className={`flex h-6 w-8 items-center justify-center rounded-md border font-mono text-[10px] font-bold transition-all ${
                    isOn
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-400/60 bg-slate-300 text-slate-700"
                  }`}
                  title={`SSR ${index + 1}: ${isOn ? "ON (1)" : "OFF (0)"}`}
                >
                  S{index + 1}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
