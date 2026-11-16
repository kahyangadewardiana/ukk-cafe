// Menghitung HPP dan margin dari sebuah menu.
// HPP = total takaran bahan x harga per satuan dasar.
// Margin = harga jual - HPP.
//
// Jika ada bahan yang belum memiliki harga, HPP dan margin bernilai null.
// Menggunakan Decimal Prisma agar perhitungan lebih akurat.

export interface Desimal<D> {
  mul(x: D | number | string): D;
  plus(x: D | number | string): D;
  minus(x: D | number | string): D;
}

export type BarisHpp<D> = {
  jumlahBahan: D; // takaran bahan untuk satu porsi
  hargaPerSatuanDasar: D; // harga per g/ml/pcs
  punyaHarga: boolean; // apakah bahan sudah memiliki harga
};

export function hitungHpp<D extends Desimal<D>>(resep: BarisHpp<D>[]): D | null {
  if (resep.length === 0) return null; // resep masih kosong
  if (resep.some((r) => !r.punyaHarga)) return null; // ada bahan yang belum memiliki harga

  // Hitung dan jumlahkan biaya semua bahan.
  let total = resep[0].jumlahBahan.mul(resep[0].hargaPerSatuanDasar);
  for (let i = 1; i < resep.length; i++) {
    total = total.plus(resep[i].jumlahBahan.mul(resep[i].hargaPerSatuanDasar));
  }
  return total;
}

// Hitung margin dari harga jual dikurangi HPP.
export function hitungMargin<D extends Desimal<D>>(hargaJual: D, hpp: D | null): D | null {
  return hpp === null ? null : hargaJual.minus(hpp);
}