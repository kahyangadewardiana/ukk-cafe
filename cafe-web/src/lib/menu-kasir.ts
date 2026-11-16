// Mengambil daftar menu untu Kasir (Daftar menu dan Buat Pesanan).
// Kasir Tidak bisa melihat resep, HPP, dan Margin 
// Resep hanya untuk menentukan status (tersedia/habis/...)

import { hitungStatusMenu, type StatusMenu } from "@/lib/menu-status";
import {prisma} from "@/lib/prisma";

export type MenuKasir = {
    id: number;
    nama: string;
    kategori: string | null;
    harga: string; // tulisan, bukan Decimal supaya bisa dikirm ke komponen browser
    status: StatusMenu;
};

export async function ambilMenuUntukKasir(): Promise<MenuKasir[]> {
    const daftar = await prisma.menu.findMany({
        orderBy: {namaMenu: "asc"},
        include: {resep: {include: {ingredient: {select: {stok: true}}}}},
    });

    return daftar.map((m) => ({
        id: m.id,
        nama: m.namaMenu,
        kategori: m.kategori,
        harga: m.hargaJual.toString(),
        status: hitungStatusMenu(
            m.isActive,
            m.resep.map((r)=> ({jumlahBahan: Number(r.jumlahBahan),
                stokBahan: Number(r.ingredient.stok)
            })),
        ),
    }));
}