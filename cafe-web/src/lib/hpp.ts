// FILE INI: menghitung HPP dan Margin sebuah menu.
//
// Rumus dari soal:
//   HPP    = jumlah dari (takaran bahan x harga bahan per satuan dasar)  untuk semua bahan di resep
//   Margin = harga jual - HPP
//
// Contoh: Latte, biji kopi 18 g x Rp100/g = Rp1.800, susu 150 ml x Rp20/ml = Rp3.000 -> HPP Rp4.800.
// Harga jual Rp25.000 -> Margin Rp20.200.
//
// Kalau SATU bahan belum punya harga (belum pernah dapat harga dari Supplier), HPP belum bisa
// dihitung jujur, jadi hasilnya null (di layar tampil "-"). Daripada menampilkan angka bohong.
//
// Kita pakai "Desimal" (bentuk angka dari Prisma) supaya tidak ada salah hitung 0.1 + 0.2.
// Bentuknya dibuat generik: cukup ada .mul dan .plus, jadi Decimal asli Prisma langsung cocok.

export interface Desimal<D> {
  mul(x: D | number | string): D;
  plus(x: D | number | string): D;
  minus(x: D | number | string): D;
}

export type BarisHpp<D> = {
  jumlahBahan: D; // takaran untuk 1 porsi
  hargaPerSatuanDasar: D; // harga bahan per g/ml/pcs
  punyaHarga: boolean; // true kalau sudah pernah dapat harga (tanggalUpdateHarga tidak kosong)
};

export function hitungHpp<D extends Desimal<D>>(resep: BarisHpp<D>[]): D | null {
  if (resep.length === 0) return null; // menu tanpa resep: tidak ada HPP
  if (resep.some((r) => !r.punyaHarga)) return null; // ada bahan tanpa harga: belum bisa dihitung

  // Jumlahkan takaran x harga tiap bahan.
  let total = resep[0].jumlahBahan.mul(resep[0].hargaPerSatuanDasar);
  for (let i = 1; i < resep.length; i++) {
    total = total.plus(resep[i].jumlahBahan.mul(resep[i].hargaPerSatuanDasar));
  }
  return total;
}

// Margin = harga jual - HPP. Kalau HPP belum ada, margin juga belum ada.
export function hitungMargin<D extends Desimal<D>>(hargaJual: D, hpp: D | null): D | null {
  return hpp === null ? null : hargaJual.minus(hpp);
}
