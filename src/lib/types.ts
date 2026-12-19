export type CapBankMode = "AUTO" | "MANUAL";

export type CapBankStatus =
  | "OPTIMAL"
  | "NAIK_STEP"
  | "TURUN_STEP"
  | "TUNGGU_STABIL"
  | "MANUAL";

export type SsrBit = 0 | 1;

export type SsrArray = [SsrBit, SsrBit, SsrBit, SsrBit, SsrBit];

export interface CapBankRealtime {
  waktu: string;
  pzem_valid: boolean;
  tegangan: number;
  arus: number;
  daya: number;
  daya_semu: number;
  daya_reaktif: number;
  energi: number;
  frekuensi: number;
  pf: number;
  pf_hitung: number;
  ssr: SsrArray;
  jumlah_ssr: number;
  mode: CapBankMode;
  status: CapBankStatus;
}

export interface CapBankHistoryPoint {
  id: string;
  waktu: string;
  label: string;
  timestamp: number | null;
  pf: number;
  pf_hitung: number;
  daya: number;
  arus: number;
  tegangan: number;
  daya_reaktif: number;
  jumlah_ssr: number;
}

export interface CapBankControlCommand {
  cmd_id: number;
  mode: CapBankMode;
  ssr: SsrArray;
}
