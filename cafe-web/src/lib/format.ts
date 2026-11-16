// Berisi fungsi untuk merapikan tampilan angka, uang, dan tanggal.

// Mengubah angka menjadi format Indonesia.
export function formatAngka(nilai: { toString(): string } | number, maksDesimal = 3): string {
  return Number(nilai.toString()).toLocaleString("id-ID", { maximumFractionDigits: maksDesimal });
}

// Mengubah angka menjadi format rupiah.
export function formatRupiah(nilai: { toString(): string } | number, maksDesimal = 2): string {
  return "Rp" + formatAngka(nilai, maksDesimal);
}

// Menampilkan tanggal sesuai zona waktu Jakarta.
export function formatTanggal(tanggal: Date): string {
  return tanggal.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

// ..Mengambil tanggal hari ini dalam format YYYY-MM-DD berdasarkan waktu Jakarta.
export function hariIniWib(sekarang: Date = new Date()): string {
  return sekarang.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}
