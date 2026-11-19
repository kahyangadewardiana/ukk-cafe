// FILE INI: isi "keranjang" pesanan di HP + hitungan ringkasan biayanya. Murni, bisa diuji.
//
// PENTING: angka di layar Konfirmasi hanya PERKIRAAN supaya Pelanggan tahu kira-kira totalnya.
// Yang resmi dan yang tercetak di struk adalah angka dari SERVER (harga bisa berubah antara
// saat memilih dan saat memesan). Rumusnya sengaja sama dengan server supaya biasanya persis sama:
//   Service = 5% x Subtotal
//   Pajak   = 10% x (Subtotal + Service)     <- dari subtotal DITAMBAH service
//   dibulatkan ke sen terdekat, tiap angka sendiri-sendiri.

export const JUMLAH_MAKS = 999;

export type ItemKeranjang = { menuId: number; nama: string; hargaSen: number; jumlah: number };

// Pasang jumlah suatu menu. Jumlah 0 atau kurang = menu dikeluarkan dari keranjang.
// Menu yang sudah ada jumlahnya DIGANTI (bukan dijumlahkan), karena layar Detail Menu menampilkan jumlah akhir.
export function pasangJumlah(keranjang: ItemKeranjang[], item: Omit<ItemKeranjang, "jumlah">, jumlah: number): ItemKeranjang[] {
  const sisa = keranjang.filter((k) => k.menuId !== item.menuId);
  const j = Math.min(Math.max(Math.floor(jumlah), 0), JUMLAH_MAKS);
  if (j === 0) return sisa;
  // Urutan tetap: menu lama tetap di tempatnya, menu baru di akhir.
  const adaDulu = keranjang.some((k) => k.menuId === item.menuId);
  return adaDulu
    ? keranjang.map((k) => (k.menuId === item.menuId ? { ...k, jumlah: j } : k))
    : [...sisa, { ...item, jumlah: j }];
}

export const hapusItem = (keranjang: ItemKeranjang[], menuId: number): ItemKeranjang[] =>
  keranjang.filter((k) => k.menuId !== menuId);

export const jumlahDi = (keranjang: ItemKeranjang[], menuId: number): number =>
  keranjang.find((k) => k.menuId === menuId)?.jumlah ?? 0;

export const totalPorsi = (keranjang: ItemKeranjang[]): number => keranjang.reduce((a, k) => a + k.jumlah, 0);

export const subtotalSen = (keranjang: ItemKeranjang[]): number => keranjang.reduce((a, k) => a + k.hargaSen * k.jumlah, 0);

export type Biaya = { subtotal: number; service: number; pajak: number; total: number };

export function hitungBiaya(subtotal: number): Biaya {
  // "+ 50" lalu dibagi 100 dan dibulatkan ke bawah = pembulatan ke sen terdekat.
  const service = Math.floor((subtotal * 5 + 50) / 100);
  const pajak = Math.floor(((subtotal + service) * 10 + 50) / 100);
  return { subtotal, service, pajak, total: subtotal + service + pajak };
}
