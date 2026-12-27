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
    ? "bg-[#CBD5E1]"
    : !isValid
      ? "bg-[#C85A3A]"
      : isOptimalRange
        ? "bg-[#0F9D8E]"
        : isLowPf
          ? "bg-[#E0A83B]"
          : "bg-[#0F9D8E]";

  const valueColorClass = !realtime
    ? "text-[#7C8794]"
    : !isValid
      ? "text-[#B84A2F]"
      : isLowPf
        ? "text-[#B87D14]"
        : "text-[#1E293B]";

  const statusMeta = realtime ? getStatusMeta(realtime.status) : null;

  return (
    <section className="industrial-card relative overflow-hidden rounded-3xl p-5 sm:p-6">
      <div className="relative flex flex-col gap-5">
        {/* Top Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F5F3] text-[#0D756A]">
              <Gauge className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                Power Factor (Cos φ)
              </h2>
              <p className="text-[11px] text-[#7C8794]">
                Target kompensasi: <span className="font-mono font-semibold text-[#0D756A]">0.95 – 1.00</span>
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
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E9EC] bg-[#F5F7F7] px-3 py-1 text-[11px] font-semibold text-[#64748B]">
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
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#B6DFDA] bg-[#E6F5F3] px-2 py-0.5 text-xs font-semibold text-[#0D756A]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0F9D8E]" />
                Target
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-3">
            <div className="rounded-2xl border border-[#E4E9EC] bg-[#F5F7F7] px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                <Activity className="h-3 w-3 text-[#0D756A]" />
                PF Hitung
              </div>
              <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#1E293B] sm:text-lg">
                {realtime ? formatNumber(pfHitung, 3) : "---"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E4E9EC] bg-[#F5F7F7] px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                <Layers className="h-3 w-3 text-[#0D756A]" />
                SSR Aktif
              </div>
              <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#1E293B] sm:text-lg">
                {realtime ? `${realtime.jumlah_ssr} / 5` : "- / 5"}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bar Toward 0.95 - 1.00 Target Zone */}
        <div className="space-y-2">
          <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-[#E4E9EC] bg-[#E8EEEE]">
            {/* Target zone highlight 0.95 - 1.00 */}
            <div
              className="pointer-events-none absolute inset-y-0 right-0 z-0 w-[5%] bg-[#0F9D8E]/20"
              title="Zona Target 0.95 - 1.00"
            />
            {/* Reference tick 0.85 */}
            <div
              className="pointer-events-none absolute inset-y-0 left-[85%] z-20 w-[2px] bg-[#E0A83B]"
              aria-hidden="true"
            />
            {/* Reference tick 0.95 */}
            <div
              className="pointer-events-none absolute inset-y-0 left-[95%] z-20 w-[2px] bg-[#0F9D8E]"
              aria-hidden="true"
            />
            {/* Actual bar */}
            <div
              className={`relative z-10 h-full rounded-full transition-all duration-500 ease-out ${barColorClass}`}
              style={{ width: `${Math.max(progressPct, realtime ? 2 : 0)}%` }}
            />
          </div>

          <div className="relative flex items-center justify-between font-mono text-[10px] text-[#64748B]">
            <span>0.00</span>
            <span className="hidden text-[#64748B] sm:inline">0.50</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-medium text-[#B87D14]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E0A83B]" />
                0.85 Min
              </span>
              <span className="flex items-center gap-1 font-semibold text-[#0D756A]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#0F9D8E]" />
                0.95–1.00 Target
              </span>
            </div>
          </div>
        </div>

        {/* Status Note + Compact Step Bar */}
        <div className="flex flex-col gap-2 border-t border-[#E4E9EC] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#64748B]">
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
                      ? "border-[#9FD4CD] bg-[#E6F5F3] text-[#0D756A]"
                      : "border-[#E2E8F0] bg-[#F5F7F7] text-[#8A949E]"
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
