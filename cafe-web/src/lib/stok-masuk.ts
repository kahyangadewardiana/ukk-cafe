// Mengatur aturan validasi stok masuk.
//
// Aturan stok masuk:
// - Bahan harus dipilih dan terdaftar.
// - Jumlah harus lebih dari 0.
// - Tanggal wajib diisi, harus valid, dan tidak boleh melewati hari ini.

export type IsianStokMasuk = { bahanId: string; jumlah: string; tanggal: string };
export type ErrorStokMasuk = { bahanId?: string; jumlah?: string; tanggal?: string };

export type HasilStokMasuk =
  | { ok: true; bahanId: number; jumlah: string; tanggal: string }
  | { ok: false; errors: ErrorStokMasuk };

// Memeriksa dan merapikan format jumlah stok.
export function bacaJumlahMasuk(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  if (n <= 0 || n > 999_999_999.999) return null;
  return s;
}

// Memastikan tanggal sesuai format dan benar-benar ada di kalender.
export function tanggalAsli(t: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(`${t}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t;
}

// Memeriksa bahan, jumlah, dan tanggal stok masuk.
export function validasiStokMasuk(isian: IsianStokMasuk, idBahanYangAda: Set<number>, hariIni: string): HasilStokMasuk {
  const errors: ErrorStokMasuk = {};

  // Memastikan bahan dipilih dan terdaftar.
  const id = isian.bahanId.trim() === "" ? NaN : Number(isian.bahanId);
  if (!Number.isInteger(id)) errors.bahanId = "Pilih bahan";
  else if (!idBahanYangAda.has(id)) errors.bahanId = "Bahan tidak terdaftar";

  // Memastikan jumlah berupa angka lebih dari 0.
  const jumlah = bacaJumlahMasuk(isian.jumlah);
  if (jumlah === null) errors.jumlah = "Jumlah harus angka lebih dari 0 (maksimal 3 angka di belakang koma)";

  // Memastikan tanggal wajib diisi, valid, dan tidak melewati hari ini.
  const tgl = isian.tanggal.trim();
  if (tgl === "") errors.tanggal = "Tanggal pembelian wajib diisi";
  else if (!tanggalAsli(tgl)) errors.tanggal = "Tanggal tidak valid";
  else if (tgl > hariIni) errors.tanggal = "Tanggal pembelian tidak boleh di masa depan";

  // Mengembalikan hasil validasi.
  if (Object.keys(errors).length > 0 || jumlah === null) return { ok: false, errors };
  return { ok: true, bahanId: id, jumlah, tanggal: tgl };
}