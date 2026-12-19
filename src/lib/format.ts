import type {
  CapBankHistoryPoint,
  CapBankMode,
  CapBankRealtime,
  CapBankStatus,
  SsrArray,
  SsrBit,
} from "./types";

const WIB_OFFSET_MS_THRESHOLD = 15_000;

const VALID_STATUSES: ReadonlySet<CapBankStatus> = new Set([
  "OPTIMAL",
  "NAIK_STEP",
  "TURUN_STEP",
  "TUNGGU_STABIL",
  "MANUAL",
]);

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function toBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (value === 1 || value === "1" || value === "true") {
    return true;
  }
  if (value === 0 || value === "0" || value === "false") {
    return false;
  }
  return fallback;
}

export function toSsrBit(value: unknown): SsrBit {
  return value === 1 || value === "1" || value === true ? 1 : 0;
}

/**
 * Menjamin array SSR selalu tepat 5 elemen angka 0 atau 1 (bukan boolean).
 */
export function normalizeSsr(raw: unknown): SsrArray {
  if (Array.isArray(raw)) {
    return [
      toSsrBit(raw[0]),
      toSsrBit(raw[1]),
      toSsrBit(raw[2]),
      toSsrBit(raw[3]),
      toSsrBit(raw[4]),
    ];
  }
  if (raw && typeof raw === "object") {
    const record = raw as Record<string, unknown>;
    return [
      toSsrBit(record["0"]),
      toSsrBit(record["1"]),
      toSsrBit(record["2"]),
      toSsrBit(record["3"]),
      toSsrBit(record["4"]),
    ];
  }
  return [0, 0, 0, 0, 0];
}

export function countActiveSsr(ssr: SsrArray): number {
  return ssr.reduce<number>((sum, bit) => sum + (bit === 1 ? 1 : 0), 0);
}

/**
 * Parse string waktu "YYYY-MM-DD HH:MM:SS" sebagai WIB (UTC+7 / +07:00).
 */
export function parseWibTimestamp(waktu?: string | null): number | null {
  if (!waktu || typeof waktu !== "string") {
    return null;
  }
  const trimmed = waktu.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(trimmed);
  if (!match) {
    const fallback = Date.parse(trimmed);
    return Number.isFinite(fallback) ? fallback : null;
  }
  const [, year, month, day, hour, minute, second] = match;
  const isoWib = `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`;
  const ms = Date.parse(isoWib);
  return Number.isFinite(ms) ? ms : null;
}

export function getOnlineStatus(
  waktu?: string | null,
  nowMs: number = Date.now(),
): { online: boolean; diffSeconds: number | null } {
  const deviceMs = parseWibTimestamp(waktu);
  if (deviceMs === null) {
    return { online: false, diffSeconds: null };
  }
  const diffMs = Math.abs(nowMs - deviceMs);
  return {
    online: diffMs <= WIB_OFFSET_MS_THRESHOLD,
    diffSeconds: Math.round((nowMs - deviceMs) / 1000),
  };
}

export function formatShortTime(waktu?: string | null): string {
  if (!waktu || typeof waktu !== "string") {
    return "--:--:--";
  }
  const trimmed = waktu.trim();
  const parts = trimmed.split(/[ T]/);
  if (parts.length >= 2 && parts[1]) {
    return parts[1].slice(0, 8);
  }
  return trimmed;
}

/**
 * Format timestamp epoch saat ini ke waktu WIB (UTC+7) "YYYY-MM-DD HH:MM:SS" dan label "HH:MM:SS".
 */
export function formatWibNow(nowMs: number = Date.now()): {
  waktu: string;
  label: string;
} {
  const wib = new Date(nowMs + 7 * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = wib.getUTCFullYear();
  const mm = pad(wib.getUTCMonth() + 1);
  const dd = pad(wib.getUTCDate());
  const hh = pad(wib.getUTCHours());
  const min = pad(wib.getUTCMinutes());
  const ss = pad(wib.getUTCSeconds());
  return {
    waktu: `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`,
    label: `${hh}:${min}:${ss}`,
  };
}

/**
 * Membuat titik grafik baru dari snapshot realtime dengan label waktu WIB saat ini.
 */
export function createLiveHistoryPoint(
  realtime: CapBankRealtime,
  nowMs: number = Date.now(),
): CapBankHistoryPoint {
  const { waktu, label } = formatWibNow(nowMs);
  return {
    id: `live_${Math.floor(nowMs / 1000)}`,
    waktu,
    label,
    timestamp: nowMs,
    pf: Number(toNumber(realtime.pf, 0).toFixed(3)),
    pf_hitung: Number(toNumber(realtime.pf_hitung, realtime.pf).toFixed(3)),
    daya: Number(toNumber(realtime.daya, 0).toFixed(1)),
    arus: Number(toNumber(realtime.arus, 0).toFixed(3)),
    tegangan: Number(toNumber(realtime.tegangan, 0).toFixed(1)),
    daya_reaktif: Number(toNumber(realtime.daya_reaktif, 0).toFixed(1)),
    jumlah_ssr: Math.max(0, Math.min(5, Math.round(toNumber(realtime.jumlah_ssr, 0)))),
  };
}

function getPointSecondKey(point: CapBankHistoryPoint): string {
  if (point.timestamp !== null && Number.isFinite(point.timestamp)) {
    return String(Math.floor(point.timestamp / 1000));
  }
  return point.label;
}

/**
 * Menambahkan titik baru ke rolling buffer maksimal 30 titik.
 * Menghindari duplikasi jika sudah ada titik pada detik yang sama.
 */
export function appendRollingHistory(
  prev: CapBankHistoryPoint[],
  nextPoint: CapBankHistoryPoint,
  maxPoints = 30,
): CapBankHistoryPoint[] {
  const nextKey = getPointSecondKey(nextPoint);

  if (prev.length > 0) {
    const lastIndex = prev.length - 1;
    const lastPoint = prev[lastIndex];
    if (
      lastPoint &&
      (getPointSecondKey(lastPoint) === nextKey || lastPoint.label === nextPoint.label)
    ) {
      const updated = prev.slice();
      updated[lastIndex] = nextPoint;
      return updated.slice(-maxPoints);
    }
  }

  return [...prev, nextPoint].slice(-maxPoints);
}

/**
 * Menggabungkan data awal dari /history dengan titik live yang mungkin masuk lebih dulu,
 * menghindari duplikasi pada detik yang sama dan membatasi ke 30 titik terakhir.
 */
export function mergeInitialHistory(
  initialHistory: CapBankHistoryPoint[],
  existingLive: CapBankHistoryPoint[],
  maxPoints = 30,
): CapBankHistoryPoint[] {
  if (existingLive.length === 0) {
    return initialHistory.slice(-maxPoints);
  }

  const bySecond = new Map<string, CapBankHistoryPoint>();
  for (const point of initialHistory) {
    bySecond.set(getPointSecondKey(point), point);
  }
  for (const point of existingLive) {
    bySecond.set(getPointSecondKey(point), point);
  }

  const merged = Array.from(bySecond.values());
  merged.sort((a, b) => {
    if (a.timestamp !== null && b.timestamp !== null) {
      return a.timestamp - b.timestamp;
    }
    return a.id.localeCompare(b.id);
  });

  return merged.slice(-maxPoints);
}

export function formatDatePart(waktu?: string | null): string {
  if (!waktu || typeof waktu !== "string") {
    return "----/--/--";
  }
  const trimmed = waktu.trim();
  const parts = trimmed.split(/[ T]/);
  return parts[0] || trimmed;
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "--";
  }
  return value.toFixed(decimals);
}

export function normalizeMode(raw: unknown): CapBankMode {
  return raw === "MANUAL" ? "MANUAL" : "AUTO";
}

export function normalizeStatus(raw: unknown): CapBankStatus {
  if (typeof raw === "string" && VALID_STATUSES.has(raw as CapBankStatus)) {
    return raw as CapBankStatus;
  }
  return "TUNGGU_STABIL";
}

export function normalizeRealtime(raw: unknown): CapBankRealtime | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const ssr = normalizeSsr(obj.ssr);
  const jumlahSsr =
    obj.jumlah_ssr !== undefined ? toNumber(obj.jumlah_ssr, countActiveSsr(ssr)) : countActiveSsr(ssr);

  return {
    waktu: typeof obj.waktu === "string" ? obj.waktu : "",
    pzem_valid: toBoolean(obj.pzem_valid, false),
    tegangan: toNumber(obj.tegangan, 0),
    arus: toNumber(obj.arus, 0),
    daya: toNumber(obj.daya, 0),
    daya_semu: toNumber(obj.daya_semu, 0),
    daya_reaktif: toNumber(obj.daya_reaktif, 0),
    energi: toNumber(obj.energi, 0),
    frekuensi: toNumber(obj.frekuensi, 0),
    pf: toNumber(obj.pf, 0),
    pf_hitung: toNumber(obj.pf_hitung, 0),
    ssr,
    jumlah_ssr: Math.max(0, Math.min(5, Math.round(jumlahSsr))),
    mode: normalizeMode(obj.mode),
    status: normalizeStatus(obj.status),
  };
}

export function normalizeHistory(raw: unknown): CapBankHistoryPoint[] {
  if (!raw || typeof raw !== "object") {
    return [];
  }

  const entries: Array<[string, unknown]> = Array.isArray(raw)
    ? raw.map((item, idx) => [String(idx), item])
    : Object.entries(raw as Record<string, unknown>);

  const points: CapBankHistoryPoint[] = [];

  for (const [key, value] of entries) {
    if (!value || typeof value !== "object") {
      continue;
    }
    const obj = value as Record<string, unknown>;
    const waktu = typeof obj.waktu === "string" ? obj.waktu : key;
    const timestamp = parseWibTimestamp(waktu);
    const ssr = normalizeSsr(obj.ssr);

    points.push({
      id: key,
      waktu,
      label: formatShortTime(waktu),
      timestamp,
      pf: Number(toNumber(obj.pf, 0).toFixed(3)),
      pf_hitung: Number(toNumber(obj.pf_hitung, toNumber(obj.pf, 0)).toFixed(3)),
      daya: Number(toNumber(obj.daya, 0).toFixed(1)),
      arus: Number(toNumber(obj.arus, 0).toFixed(3)),
      tegangan: Number(toNumber(obj.tegangan, 0).toFixed(1)),
      daya_reaktif: Number(toNumber(obj.daya_reaktif, 0).toFixed(1)),
      jumlah_ssr:
        obj.jumlah_ssr !== undefined
          ? Math.max(0, Math.min(5, Math.round(toNumber(obj.jumlah_ssr, 0))))
          : countActiveSsr(ssr),
    });
  }

  points.sort((a, b) => {
    if (a.timestamp !== null && b.timestamp !== null) {
      return a.timestamp - b.timestamp;
    }
    return a.id.localeCompare(b.id);
  });

  return points.slice(-30);
}

export interface StatusMeta {
  label: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export function getStatusMeta(status: CapBankStatus): StatusMeta {
  switch (status) {
    case "OPTIMAL":
      return {
        label: "OPTIMAL",
        description: "Faktor daya berada dalam rentang target ideal.",
        badgeClass:
          "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.18)]",
        dotClass: "bg-emerald-400",
      };
    case "NAIK_STEP":
      return {
        label: "NAIK STEP",
        description: "Menambah step kapasitor untuk menaikkan PF.",
        badgeClass:
          "border-amber-500/40 bg-amber-500/15 text-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.16)]",
        dotClass: "bg-amber-400",
      };
    case "TURUN_STEP":
      return {
        label: "TURUN STEP",
        description: "Mengurangi step kapasitor untuk mencegah over-kompensasi.",
        badgeClass:
          "border-sky-500/40 bg-sky-500/15 text-sky-300 shadow-[0_0_16px_rgba(56,189,248,0.16)]",
        dotClass: "bg-sky-400",
      };
    case "TUNGGU_STABIL":
      return {
        label: "TUNGGU STABIL",
        description: "Menunggu pembacaan beban dan PF stabil.",
        badgeClass:
          "border-slate-500/40 bg-slate-500/15 text-slate-200",
        dotClass: "bg-slate-400",
      };
    case "MANUAL":
      return {
        label: "MANUAL",
        description: "Relay SSR dikontrol manual oleh pengguna.",
        badgeClass:
          "border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_16px_rgba(6,182,212,0.16)]",
        dotClass: "bg-cyan-400",
      };
  }
}

export function formatRelativeDiff(diffSeconds: number | null): string {
  if (diffSeconds === null) {
    return "Menunggu timestamp RTC";
  }
  const abs = Math.abs(diffSeconds);
  if (abs <= 2) {
    return "Baru saja";
  }
  if (abs < 60) {
    return diffSeconds >= 0 ? `${abs} dtk lalu` : `+${abs} dtk (jam maju)`;
  }
  const mins = Math.floor(abs / 60);
  if (mins < 60) {
    return diffSeconds >= 0 ? `${mins} mnt lalu` : `+${mins} mnt (jam maju)`;
  }
  const hours = Math.floor(mins / 60);
  return diffSeconds >= 0 ? `${hours} jam lalu` : `+${hours} jam (jam maju)`;
}
