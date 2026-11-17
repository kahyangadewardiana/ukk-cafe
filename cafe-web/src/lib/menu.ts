// Aturan untuk memeriksa data menu. Tidak berhubungan langsung dengan database.
//
// Aturan:
// - Nama menu wajib diisi, maksimal 100 karakter.
// - Kategori boleh kosong, maksimal 50 karakter.
// - Deskripsi boleh kosong, maksimal 500 karakter.
// - Harga jual wajib berupa angka 0 atau lebih, maksimal 2 angka desimal.

export const NAMA_MENU_MAKS = 100;
export const KATEGORI_MAKS = 50;
export const DESKRIPSI_MAKS = 500;
// Pilihan kategori diambil dari master_kategori_menu.csv (Minuman, Makanan).

export type IsianMenu = { nama: string; kategori: string; deskripsi: string; hargaJual: string };
export type ErrorMenu = { nama?: string; kategori?: string; deskripsi?: string; hargaJual?: string };

export type HasilMenu =
  | { ok: true; nama: string; kategori: string | null; deskripsi: string | null; hargaJual: string }
  | { ok: false; errors: ErrorMenu };

// Mengubah input harga menjadi format angka yang rapi.
// Contoh: "25000" dibaca sebagai 25000, sedangkan "25.000" tidak dianggap ribuan.
// Harga boleh memakai koma atau titik untuk angka desimal, maksimal 2 angka.
export function bacaHarga(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  // Batas terbesar sesuai kolom database DECIMAL(12,2).
  if (Number(s) > 9_999_999_999.99) return null;
  return s;
}

export function validasiMenu(isian: IsianMenu): HasilMenu {
  const errors: ErrorMenu = {};

  // Memeriksa nama menu.
  const nama = isian.nama.trim();
  if (nama === "") errors.nama = "Nama menu wajib diisi";
  else if (nama.length > NAMA_MENU_MAKS) errors.nama = `Nama menu maksimal ${NAMA_MENU_MAKS} karakter`;

  // Memeriksa panjang kategori.
  const kategori = isian.kategori.trim();
  if (kategori.length > KATEGORI_MAKS) errors.kategori = `Kategori maksimal ${KATEGORI_MAKS} karakter`;

  // Memeriksa panjang deskripsi.
  const deskripsi = isian.deskripsi.trim();
  if (deskripsi.length > DESKRIPSI_MAKS) errors.deskripsi = `Deskripsi maksimal ${DESKRIPSI_MAKS} karakter`;

  // Memeriksa format dan nilai harga jual.
  const harga = bacaHarga(isian.hargaJual);
  if (isian.hargaJual.trim() === "") errors.hargaJual = "Harga jual wajib diisi";
  else if (harga === null) errors.hargaJual = "Harga jual harus angka 0 atau lebih (maksimal 2 angka di belakang koma)";

  // Jika ada kesalahan, kembalikan daftar kesalahannya.
  if (Object.keys(errors).length > 0 || harga === null) return { ok: false, errors };
  return {
    ok: true,
    nama,
    kategori: kategori === "" ? null : kategori, // Jika kosong, nilainya menjadi null.
    deskripsi: deskripsi === "" ? null : deskripsi,
    hargaJual: harga,
  };
}