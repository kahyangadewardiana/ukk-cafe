// FILE INI: aturan untuk mencatat stok masuk (penerimaan bahan).
//
// Aturan:
//  - Bahan harus dipilih dan terdaftar.
//  - Jumlah harus lebih dari 0 (dalam satuan dasar bahan).
//  - Tanggal pembelian wajib, bentuknya "2026-11-10", dan tidak boleh di masa depan.

export type IsianStokMasuk = { bahanId: string; jumlah: string; tanggal: string };
export type ErrorStokMasuk = { bahanId?: string; jumlah?: string; tanggal?: string };

export type HasilStokMasuk =
  | { ok: true; bahanId: number; jumlah: string; tanggal: string }
  | { ok: false; errors: ErrorStokMasuk };

// Ubah tulisan jumlah jadi tulisan angka rapi. Harus > 0.
export function bacaJumlahMasuk(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  if (n <= 0 || n > 999_999_999.999) return null;
  return s;
}

// Apakah tulisan "2026-02-30" itu tanggal sungguhan? (30 Februari tidak ada.)
export function tanggalAsli(t: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(`${t}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t;
}

// "hariIni" = tanggal hari ini menurut jam Jakarta, bentuk "2026-11-10" (lihat hariIniWib di format.ts).
// Membandingkan tulisan seperti ini aman karena bentuknya tahun-bulan-hari.
export function validasiStokMasuk(isian: IsianStokMasuk, idBahanYangAda: Set<number>, hariIni: string): HasilStokMasuk {
  const errors: ErrorStokMasuk = {};

  const id = isian.bahanId.trim() === "" ? NaN : Number(isian.bahanId);
  if (!Number.isInteger(id)) errors.bahanId = "Pilih bahan";
  else if (!idBahanYangAda.has(id)) errors.bahanId = "Bahan tidak terdaftar";

  const jumlah = bacaJumlahMasuk(isian.jumlah);
  if (jumlah === null) errors.jumlah = "Jumlah harus angka lebih dari 0 (maksimal 3 angka di belakang koma)";

  const tgl = isian.tanggal.trim();
  if (tgl === "") errors.tanggal = "Tanggal pembelian wajib diisi";
  else if (!tanggalAsli(tgl)) errors.tanggal = "Tanggal tidak valid";
  else if (tgl > hariIni) errors.tanggal = "Tanggal pembelian tidak boleh di masa depan";

  if (Object.keys(errors).length > 0 || jumlah === null) return { ok: false, errors };
  return { ok: true, bahanId: id, jumlah, tanggal: tgl };
}
