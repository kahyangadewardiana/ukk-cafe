// FILE INI: aturan kecil untuk kotak "Cari" di halaman yang datanya banyak.
// Aturannya: tidak peduli huruf besar/kecil, dan spasi di awal/akhir kata dibuang.
//   cocokKata("Biji kopi arabika", " ARABIKA ")  -> true
//   cocokKata("Susu UHT", "")                     -> true   (kata kosong = semua cocok)

export function cocokKata(teks: string, kata: string): boolean {
  const cari = kata.trim().toLowerCase();
  if (cari === "") return true;
  return teks.toLowerCase().includes(cari);
}
