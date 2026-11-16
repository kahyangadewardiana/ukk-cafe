export const SKALA_UANG = 2; // 2 angka di belakang koma
export const SKALA_STOK = 3; // 3 angka di belakang koma

// Ubah tulisan angka ("25000.50") jadi bilangan bulat ("2500050n") sesuai skala.
// Nilai dari database (Decimal) dikirim lewat toString() lebih dulu.
export function parseSkala(nilai: { toString(): string } | string, skala: number): bigint {
  let teks = nilai.toString().trim();
  // Angka yang sangat kecil/besar kadang ditulis "1e-7". Kasus ini tidak terjadi di data kita,
  // tapi kalau muncul kita ubah dulu ke tulisan biasa supaya tidak crash.
  if (/e/i.test(teks)) teks = Number(teks).toFixed(skala);

  const minus = teks.startsWith("-");
  if (minus) teks = teks.slice(1);

  const [utuh, pecahan = ""] = teks.split(".");
  // Pecahan dipotong/diisi nol sampai tepat sepanjang skala. "5" jadi "500" (skala 3).
  const pecahanPas = pecahan.padEnd(skala, "0").slice(0, skala);
  const hasil = BigInt((utuh === "" ? "0" : utuh) + pecahanPas);
  return minus ? -hasil : hasil;
}

// Kebalikannya: bilangan bulat jadi tulisan angka dengan angka pecahan tetap.
// 11550000n, skala 2 -> "115500.00". Tulisan ini aman dikirim ke database sebagai Decimal.
export function formatSkala(n: bigint, skala: number): string {
  const minus = n < 0n;
  const teks = (minus ? -n : n).toString().padStart(skala + 1, "0");
  const utuh = teks.slice(0, teks.length - skala);
  const pecahan = teks.slice(teks.length - skala);
  return (minus ? "-" : "") + utuh + (skala > 0 ? "." + pecahan : "");
}

// Tampilan rupiah di layar dari "sen". 11550000n -> "Rp115.500". 1050n -> "Rp10,5".
// (Angka pecahan hanya muncul kalau memang ada sen-nya.)
export function formatSen(sen: bigint): string {
  const rupiah = Number(sen) / 100; // hanya untuk TAMPILAN, bukan untuk menghitung
  return "Rp" + rupiah.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

// Tampilan angka stok dari "mili". 18500n -> "18,5".
export function formatMili(mili: bigint): string {
  return (Number(mili) / 1000).toLocaleString("id-ID", { maximumFractionDigits: 3 });
}