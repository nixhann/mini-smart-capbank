"use client";

import {
  Activity,
  BatteryCharging,
  Bolt,
  CircleGauge,
  Flame,
  Waves,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/format";
import type { CapBankRealtime } from "@/lib/types";

interface MetricsGridProps {
  realtime: CapBankRealtime | null;
}

interface MetricDefinition {
  key: keyof Pick<
    CapBankRealtime,
    | "tegangan"
    | "arus"
    | "daya"
    | "daya_semu"
    | "daya_reaktif"
    | "frekuensi"
    | "energi"
  >;
  label: string;
  unit: string;
  decimals: number;
  icon: LucideIcon;
  accentClass: string;
  iconBgClass: string;
  wideOnMobile?: boolean;
}

const METRICS: MetricDefinition[] = [
  {
    key: "tegangan",
    label: "Tegangan",
    unit: "V",
    decimals: 1,
    icon: Zap,
    accentClass: "text-amber-300",
    iconBgClass: "border-amber-500/25 bg-amber-500/10 text-amber-300",
  },
  {
    key: "arus",
    label: "Arus",
    unit: "A",
    decimals: 3,
    icon: Activity,
    accentClass: "text-sky-300",
    iconBgClass: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  },
  {
    key: "daya",
    label: "Daya Aktif",
    unit: "W",
    decimals: 1,
    icon: Flame,
    accentClass: "text-emerald-300",
    iconBgClass: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  },
  {
    key: "daya_semu",
    label: "Daya Semu",
    unit: "VA",
    decimals: 1,
    icon: Bolt,
    accentClass: "text-indigo-300",
    iconBgClass: "border-indigo-500/25 bg-indigo-500/10 text-indigo-300",
  },
  {
    key: "daya_reaktif",
    label: "Daya Reaktif",
    unit: "VAR",
    decimals: 1,
    icon: CircleGauge,
    accentClass: "text-cyan-300",
    iconBgClass: "border-cyan-500/25 bg-cyan-500/10 text-cyan-300",
  },
  {
    key: "frekuensi",
    label: "Frekuensi",
    unit: "Hz",
    decimals: 1,
    icon: Waves,
    accentClass: "text-violet-300",
    iconBgClass: "border-violet-500/25 bg-violet-500/10 text-violet-300",
  },
  {
    key: "energi",
    label: "Energi Total",
    unit: "kWh",
    decimals: 3,
    icon: BatteryCharging,
    accentClass: "text-teal-300",
    iconBgClass: "border-teal-500/25 bg-teal-500/10 text-teal-300",
    wideOnMobile: true,
  },
];

export function MetricsGrid({ realtime }: MetricsGridProps) {
  return (
    <section aria-label="Metrik Listrik">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
          Parameter Listrik Real-Time
        </h2>
        <span className="font-mono text-[11px] text-slate-500">PZEM-004T</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          const rawValue = realtime ? realtime[metric.key] : null;
          return (
            <div
              key={metric.key}
              className={`industrial-card rounded-2xl p-3.5 transition-colors hover:border-slate-600/80 sm:p-4 ${
                metric.wideOnMobile ? "col-span-2 sm:col-span-3 lg:col-span-2" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-slate-400 sm:text-xs">
                  {metric.label}
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${metric.iconBgClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold tracking-tight tabular-nums text-slate-50 sm:text-2xl">
                  {realtime ? formatNumber(rawValue, metric.decimals) : "--"}
                </span>
                <span className={`font-mono text-xs font-semibold ${metric.accentClass}`}>
                  {metric.unit}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
