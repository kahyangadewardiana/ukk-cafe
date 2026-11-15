// FILE INI: aturan untuk data menu. Hanya "pemeriksa", tidak menyentuh database.
//
// Aturan:
//  - Nama menu wajib diisi (maksimal 100 huruf, sesuai kolom database).
//  - Kategori boleh kosong (maksimal 50 huruf).
//  - Deskripsi boleh kosong (singkat saja, maksimal 500 huruf).
//  - Harga jual wajib angka, 0 atau lebih, paling banyak 2 angka di belakang koma.

export const NAMA_MENU_MAKS = 100;
export const KATEGORI_MAKS = 50;
export const DESKRIPSI_MAKS = 500;
// Saran kategori yang muncul di kotak isian (boleh diketik bebas juga).
export const KATEGORI_SARAN = ["Kopi", "Non-Kopi", "Makanan Ringan"];

export type IsianMenu = { nama: string; kategori: string; deskripsi: string; hargaJual: string };
export type ErrorMenu = { nama?: string; kategori?: string; deskripsi?: string; hargaJual?: string };

export type HasilMenu =
  | { ok: true; nama: string; kategori: string | null; deskripsi: string | null; hargaJual: string }
  | { ok: false; errors: ErrorMenu };

// Ubah tulisan harga jadi tulisan angka rapi. "25000" -> "25000", "25.000" TIDAK dibaca ribuan.
// Harga ditulis polos saja: angka, boleh koma/titik untuk desimal (maks 2 angka).
export function bacaHarga(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  // Kolom database DECIMAL(12,2): paling besar 9.999.999.999,99
  if (Number(s) > 9_999_999_999.99) return null;
  return s;
}

export function validasiMenu(isian: IsianMenu): HasilMenu {
  const errors: ErrorMenu = {};

  const nama = isian.nama.trim();
  if (nama === "") errors.nama = "Nama menu wajib diisi";
  else if (nama.length > NAMA_MENU_MAKS) errors.nama = `Nama menu maksimal ${NAMA_MENU_MAKS} karakter`;

  const kategori = isian.kategori.trim();
  if (kategori.length > KATEGORI_MAKS) errors.kategori = `Kategori maksimal ${KATEGORI_MAKS} karakter`;

  const deskripsi = isian.deskripsi.trim();
  if (deskripsi.length > DESKRIPSI_MAKS) errors.deskripsi = `Deskripsi maksimal ${DESKRIPSI_MAKS} karakter`;

  const harga = bacaHarga(isian.hargaJual);
  if (isian.hargaJual.trim() === "") errors.hargaJual = "Harga jual wajib diisi";
  else if (harga === null) errors.hargaJual = "Harga jual harus angka 0 atau lebih (maksimal 2 angka di belakang koma)";

  if (Object.keys(errors).length > 0 || harga === null) return { ok: false, errors };
  return {
    ok: true,
    nama,
    kategori: kategori === "" ? null : kategori, // kosong disimpan sebagai "tidak ada"
    deskripsi: deskripsi === "" ? null : deskripsi,
    hargaJual: harga,
  };
}
