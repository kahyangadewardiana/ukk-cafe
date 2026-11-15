// FILE INI: alat kecil untuk merapikan tulisan di layar.
// Angka 2500 jadi "2.500", angka 180 jadi "Rp180", tanggal jadi "08 Nov 2026".
// Akan dipakai lagi di halaman Menu, Stok Masuk, Struk, dan Laporan.

// Rapikan angka biasa. Contoh: 2500 -> "2.500". Desimal paling banyak 3 angka.
// Prisma memberi angka desimal dalam bentuk "Decimal", jadi kita ubah dulu lewat toString().
export function formatAngka(nilai: { toString(): string } | number, maksDesimal = 3): string {
  return Number(nilai.toString()).toLocaleString("id-ID", { maximumFractionDigits: maksDesimal });
}

// Rapikan uang. Contoh: 18.5 -> "Rp18,5". Titik untuk ribuan, koma untuk desimal (gaya Indonesia).
export function formatRupiah(nilai: { toString(): string } | number, maksDesimal = 2): string {
  return "Rp" + formatAngka(nilai, maksDesimal);
}

// Rapikan tanggal. Contoh: "08 Nov 2026".
export function formatTanggal(tanggal: Date): string {
  return tanggal.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}