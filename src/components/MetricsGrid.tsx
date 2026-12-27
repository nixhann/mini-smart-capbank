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
    accentClass: "text-amber-700",
    iconBgClass: "border-amber-200 bg-amber-100 text-amber-700",
  },
  {
    key: "arus",
    label: "Arus",
    unit: "A",
    decimals: 3,
    icon: Activity,
    accentClass: "text-blue-700",
    iconBgClass: "border-blue-200 bg-blue-100 text-blue-700",
  },
  {
    key: "daya",
    label: "Daya Aktif",
    unit: "W",
    decimals: 1,
    icon: Flame,
    accentClass: "text-emerald-700",
    iconBgClass: "border-emerald-200 bg-emerald-100 text-emerald-700",
  },
  {
    key: "daya_semu",
    label: "Daya Semu",
    unit: "VA",
    decimals: 1,
    icon: Bolt,
    accentClass: "text-indigo-700",
    iconBgClass: "border-indigo-200 bg-indigo-100 text-indigo-700",
  },
  {
    key: "daya_reaktif",
    label: "Daya Reaktif",
    unit: "VAR",
    decimals: 1,
    icon: CircleGauge,
    accentClass: "text-cyan-700",
    iconBgClass: "border-cyan-200 bg-cyan-100 text-cyan-700",
  },
  {
    key: "frekuensi",
    label: "Frekuensi",
    unit: "Hz",
    decimals: 1,
    icon: Waves,
    accentClass: "text-violet-700",
    iconBgClass: "border-violet-200 bg-violet-100 text-violet-700",
  },
  {
    key: "energi",
    label: "Energi Total",
    unit: "kWh",
    decimals: 3,
    icon: BatteryCharging,
    accentClass: "text-teal-700",
    iconBgClass: "border-teal-200 bg-teal-100 text-teal-700",
    wideOnMobile: true,
  },
];

export function MetricsGrid({ realtime }: MetricsGridProps) {
  return (
    <section aria-label="Metrik Listrik">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">
          Parameter Listrik Real-Time
        </h2>
        <span className="font-mono text-[11px] font-medium text-slate-600">PZEM-004T</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          const rawValue = realtime ? realtime[metric.key] : null;
          return (
            <div
              key={metric.key}
              className={`industrial-card rounded-2xl p-3.5 transition-colors hover:border-slate-400/70 sm:p-4 ${
                metric.wideOnMobile ? "col-span-2 sm:col-span-3 lg:col-span-2" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-slate-600 sm:text-xs">
                  {metric.label}
                </span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${metric.iconBgClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-2xl">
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
