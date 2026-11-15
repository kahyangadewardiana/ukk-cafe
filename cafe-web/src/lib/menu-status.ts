// FILE INI: menentukan tulisan status sebuah menu (Tersedia / Habis / Nonaktif / Belum ada resep).
//
// Aturan dari soal:
//  - Menu NONAKTIF tidak bisa dipesan.
//  - Menu TANPA RESEP tidak bisa dipesan.
//  - Menu HABIS = stok bahan tidak cukup untuk membuat 1 porsi (dihitung dari stok, bukan diketik orang).
//
// Urutan "paling kuat" dulu: Nonaktif > Belum ada resep > Habis > Tersedia.
//
// CATATAN: di sini kita pakai angka biasa (Number) hanya untuk MENAMPILKAN status di layar.
// Saat pesanan benar-benar dibuat, pengecekan stok harus pakai Decimal di database (nanti).

export type StatusMenu = "NONAKTIF" | "BELUM_ADA_RESEP" | "HABIS" | "TERSEDIA";

export type BarisResep = { jumlahBahan: number; stokBahan: number };

export function hitungStatusMenu(isActive: boolean, resep: BarisResep[]): StatusMenu {
  if (!isActive) return "NONAKTIF";
  if (resep.length === 0) return "BELUM_ADA_RESEP";
  // 1 porsi butuh "jumlahBahan" tiap bahan. Kalau ada SATU saja yang stoknya kurang -> habis.
  const cukup = resep.every((r) => r.stokBahan >= r.jumlahBahan);
  return cukup ? "TERSEDIA" : "HABIS";
}

// Tulisan yang tampil di layar untuk tiap status.
export const LABEL_STATUS: Record<StatusMenu, string> = {
  TERSEDIA: "Tersedia",
  HABIS: "Habis",
  NONAKTIF: "Nonaktif",
  BELUM_ADA_RESEP: "Belum ada resep",
};
