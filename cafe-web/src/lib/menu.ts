// Mengatur aturan validasi data menu tanpa mengakses database.
// Nama wajib diisi, sedangkan kategori dan deskripsi boleh kosong.
// Harga jual harus berupa angka 0 atau lebih dengan maksimal 2 angka desimal.

export const NAMA_MENU_MAKS = 100;
export const KATEGORI_MAKS = 50;
export const DESKRIPSI_MAKS = 500;
// Daftar kategori yang disarankan pada formulir.
export const KATEGORI_SARAN = ["Kopi", "Non-Kopi", "Makanan Ringan"];

export type IsianMenu = { nama: string; kategori: string; deskripsi: string; hargaJual: string };
export type ErrorMenu = { nama?: string; kategori?: string; deskripsi?: string; hargaJual?: string };

export type HasilMenu =
  | { ok: true; nama: string; kategori: string | null; deskripsi: string | null; hargaJual: string }
  | { ok: false; errors: ErrorMenu };

// Memeriksa dan merapikan format harga yang dimasukkan.
export function bacaHarga(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  // Menyesuaikan batas angka dengan kolom DECIMAL(12,2).
  if (Number(s) > 9_999_999_999.99) return null;
  return s;
}

// Memeriksa semua isian menu dan mengembalikan hasil validasi.
export function validasiMenu(isian: IsianMenu): HasilMenu {
  const errors: ErrorMenu = {};

  // Periksa nama menu.
  const nama = isian.nama.trim();
  if (nama === "") errors.nama = "Nama menu wajib diisi";
  else if (nama.length > NAMA_MENU_MAKS) errors.nama = `Nama menu maksimal ${NAMA_MENU_MAKS} karakter`;

  // Periksa kategori.
  const kategori = isian.kategori.trim();
  if (kategori.length > KATEGORI_MAKS) errors.kategori = `Kategori maksimal ${KATEGORI_MAKS} karakter`;

  // Periksa deskripsi.
  const deskripsi = isian.deskripsi.trim();
  if (deskripsi.length > DESKRIPSI_MAKS) errors.deskripsi = `Deskripsi maksimal ${DESKRIPSI_MAKS} karakter`;

  // Periksa harga jual.
  const harga = bacaHarga(isian.hargaJual);
  if (isian.hargaJual.trim() === "") errors.hargaJual = "Harga jual wajib diisi";
  else if (harga === null) errors.hargaJual = "Harga jual harus angka 0 atau lebih (maksimal 2 angka di belakang koma)";

  // Kembalikan error jika ada isian yang tidak valid.
  if (Object.keys(errors).length > 0 || harga === null) return { ok: false, errors };
  return {
    ok: true,
    nama,
    kategori: kategori === "" ? null : kategori, // kategori kosong disimpan sebagai null
    deskripsi: deskripsi === "" ? null : deskripsi,
    hargaJual: harga,
  };
}