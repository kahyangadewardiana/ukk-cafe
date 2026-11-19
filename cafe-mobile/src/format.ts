// FILE INI: merapikan tulisan angka dan tanggal untuk layar. Murni (tidak menyentuh jaringan), jadi bisa diuji.
// Server mengirim uang sebagai TULISAN dua desimal, contoh "115500.00". Kita tidak mengubahnya jadi angka pecahan
// komputer (Number), supaya tidak ada selisih pembulatan.

// "115500.00" -> "Rp115.500"      "115500.50" -> "Rp115.500,50"
export function formatRupiah(teks: string): string {
  const cocok = /^(-?)(\d+)(?:\.(\d+))?$/.exec(teks.trim());
  if (!cocok) return "Rp" + teks; // bentuk tak dikenal: tampilkan apa adanya, jangan sampai crash
  const [, minus, bulat, desimal = ""] = cocok;
  const ribuan = bulat.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sen = desimal.replace(/0+$/, ""); // buang nol di belakang: "50" tetap "50", "00" jadi kosong
  return `${minus}Rp${ribuan}${sen === "" ? "" : "," + (sen.length === 1 ? sen + "0" : sen.slice(0, 2))}`;
}

// "25000.00" -> 2500000 (dalam SEN, bilangan bulat). Dipakai untuk hitungan ringkasan di keranjang.
export function teksUangKeSen(teks: string): number {
  const cocok = /^(\d+)(?:\.(\d+))?$/.exec(teks.trim());
  if (!cocok) return 0;
  const sen = (cocok[2] ?? "").padEnd(2, "0").slice(0, 2);
  return Number(cocok[1]) * 100 + Number(sen);
}

// 11550000 (sen) -> "Rp115.500"
export function formatSen(sen: number): string {
  const rupiah = Math.floor(sen / 100);
  const sisa = sen % 100;
  return formatRupiah(`${rupiah}.${String(sisa).padStart(2, "0")}`);
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const dua = (n: number): string => String(n).padStart(2, "0");

// "2026-11-10T05:41:00.000Z" -> "10 Nov 2026 12:41" (jam Jakarta, WIB = UTC+7, dihitung sendiri
// supaya tidak bergantung pada pengaturan zona waktu HP).
export function formatTanggalJam(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  const d = new Date(ms + 7 * 3600 * 1000);
  return `${dua(d.getUTCDate())} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()} ${dua(d.getUTCHours())}:${dua(d.getUTCMinutes())}`;
}
