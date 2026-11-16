// Mengambil daftar menu yang boleh dilihat oleh Kasir.
// Resep hanya digunakan untuk mengecek status menu, bukan untuk ditampilkan.
// Kasir tidak dapat melihat resep, HPP, atau margin.

import { hitungStatusMenu, type StatusMenu } from "@/lib/menu-status";
import { prisma } from "@/lib/prisma";

export type MenuKasir = {
  id: number;
  nama: string;
  kategori: string | null;
  harga: string; // Harga diubah menjadi teks agar bisa dikirim ke komponen browser.
  status: StatusMenu;
};

export async function ambilMenuUntukKasir(): Promise<MenuKasir[]> {
  // Mengambil semua menu beserta stok bahan yang dibutuhkan.
  const daftar = await prisma.menu.findMany({
    orderBy: { namaMenu: "asc" },
    include: { resep: { include: { ingredient: { select: { stok: true } } } } },
  });

  // Mengubah data menu ke format yang boleh diterima Kasir.
  return daftar.map((m) => ({
    id: m.id,
    nama: m.namaMenu,
    kategori: m.kategori,
    harga: m.hargaJual.toString(),
    status: hitungStatusMenu(
      m.isActive,
      m.resep.map((r) => ({ jumlahBahan: Number(r.jumlahBahan), stokBahan: Number(r.ingredient.stok) })),
    ),
  }));
}