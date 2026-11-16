// Membantu menghitung uang dan stok dengan hasil yang akurat.
//
// JavaScript bisa menghasilkan angka pecahan yang tidak tepat.
// Contohnya, 0.1 + 0.2 bisa menghasilkan 0.30000000000000004.
// Untuk menghindarinya, angka diubah menjadi bilangan bulat sebelum dihitung.
//
// - Uang dihitung dalam satuan sen (2 angka di belakang koma).
// - Stok dihitung dalam satuan mili (3 angka di belakang koma).
// - BigInt digunakan agar bisa menyimpan bilangan bulat yang sangat besar.

export const SKALA_UANG = 2; // Jumlah angka di belakang koma untuk uang.
export const SKALA_STOK = 3; // Jumlah angka di belakang koma untuk stok.

// Mengubah angka berbentuk teks menjadi bilangan bulat sesuai skala.
// Nilai Decimal dari database juga bisa diproses melalui fungsi ini.
export function parseSkala(nilai: { toString(): string } | string, skala: number): bigint {
  let teks = nilai.toString().trim();
  // Mengubah angka dengan format seperti "1e-7" menjadi format angka biasa.
  if (/e/i.test(teks)) teks = Number(teks).toFixed(skala);

  const minus = teks.startsWith("-");
  if (minus) teks = teks.slice(1);

  const [utuh, pecahan = ""] = teks.split(".");
  // Menyesuaikan jumlah angka di belakang koma dengan skala yang ditentukan.
  const pecahanPas = pecahan.padEnd(skala, "0").slice(0, skala);
  const hasil = BigInt((utuh === "" ? "0" : utuh) + pecahanPas);
  return minus ? -hasil : hasil;
}

// Mengubah bilangan bulat kembali menjadi teks angka dengan jumlah desimal tetap.
// Contoh: 11550000n dengan skala 2 menjadi "115500.00".
export function formatSkala(n: bigint, skala: number): string {
  const minus = n < 0n;
  const teks = (minus ? -n : n).toString().padStart(skala + 1, "0");
  const utuh = teks.slice(0, teks.length - skala);
  const pecahan = teks.slice(teks.length - skala);
  return (minus ? "-" : "") + utuh + (skala > 0 ? "." + pecahan : "");
}

// Mengubah nilai sen menjadi tampilan rupiah.
// Fungsi ini hanya untuk menampilkan harga, bukan untuk perhitungan.
export function formatSen(sen: bigint): string {
  const rupiah = Number(sen) / 100; // Mengubah sen menjadi rupiah untuk ditampilkan.
  return "Rp" + rupiah.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

// Mengubah nilai mili menjadi tampilan angka stok.
export function formatMili(mili: bigint): string {
  return (Number(mili) / 1000).toLocaleString("id-ID", { maximumFractionDigits: 3 });
}