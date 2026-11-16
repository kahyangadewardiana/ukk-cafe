// Mengatur format tanggal dan jam untuk struk.
// Contoh hasil: "10 Nov 2026 12:41" menggunakan waktu Jakarta.
// Dipisahkan dari format.ts agar file tersebut tidak perlu diubah.

export function formatTanggalJam(waktu: Date): string {
  const tanggal = waktu.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const jam = waktu.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  });
  // Mengganti titik pada format jam menjadi titik dua.
  return `${tanggal} ${jam.replace(".", ":")}`;
}