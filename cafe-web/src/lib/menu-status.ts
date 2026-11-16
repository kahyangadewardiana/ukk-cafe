// Menentukan status menu berdasarkan kondisi aktif, resep, dan stok bahan.
// Urutan prioritas: Nonaktif > Belum ada resep > Habis > Tersedia.

export type StatusMenu = "NONAKTIF" | "BELUM_ADA_RESEP" | "HABIS" | "TERSEDIA";

export type BarisResep = { jumlahBahan: number; stokBahan: number };

// Menghitung status menu berdasarkan ketersediaan bahan.
export function hitungStatusMenu(isActive: boolean, resep: BarisResep[]): StatusMenu {
  if (!isActive) return "NONAKTIF";
  if (resep.length === 0) return "BELUM_ADA_RESEP";
  // Periksa apakah stok setiap bahan cukup untuk membuat satu porsi.
  const cukup = resep.every((r) => r.stokBahan >= r.jumlahBahan);
  return cukup ? "TERSEDIA" : "HABIS";
}

// Menentukan tulisan status yang ditampilkan di halaman.
export const LABEL_STATUS: Record<StatusMenu, string> = {
  TERSEDIA: "Tersedia",
  HABIS: "Habis",
  NONAKTIF: "Nonaktif",
  BELUM_ADA_RESEP: "Belum ada resep",
};