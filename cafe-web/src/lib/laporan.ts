import { tanggalAsli } from "./stok-masuk";

export type Rentang = {
  dari: string; // "2026-11-01"
  sampai: string; // "2026-11-10"
  awal: Date; // mulai (termasuk): dari 00:00 WIB
  akhir: Date; // batas (TIDAK termasuk): sehari setelah "sampai", 00:00 WIB
};

export type HasilRentang = { ok: true; rentang: Rentang } | { ok: false; pesan: string; rentang: Rentang };

// Tanggal pertama di bulan yang sama dengan "hariIni". "2026-11-17" -> "2026-11-01".
export const awalBulan = (hariIni: string): string => hariIni.slice(0, 8) + "01";

// Tanggal sehari sesudahnya. "2026-11-30" -> "2026-12-01". (Dihitung di UTC supaya tidak terpengaruh zona waktu komputer.)
export function hariBerikut(tanggal: string): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function buat(dari: string, sampai: string): Rentang {
  return {
    dari,
    sampai,
    awal: new Date(`${dari}T00:00:00+07:00`),
    akhir: new Date(`${hariBerikut(sampai)}T00:00:00+07:00`),
  };
}

export function bacaRentang(dari: string | undefined, sampai: string | undefined, hariIni: string): HasilRentang {
  const bawaan = buat(awalBulan(hariIni), hariIni);
  const d = (dari ?? "").trim();
  const s = (sampai ?? "").trim();

  if (d === "" && s === "") return { ok: true, rentang: bawaan };
  if (d === "" || s === "") return { ok: false, pesan: "Isi kedua tanggal: dari dan sampai", rentang: bawaan };
  if (!tanggalAsli(d) || !tanggalAsli(s)) return { ok: false, pesan: "Tanggal tidak valid", rentang: bawaan };
  if (d > s) return { ok: false, pesan: "Tanggal awal tidak boleh setelah tanggal akhir", rentang: bawaan };
  return { ok: true, rentang: buat(d, s) };
}