// FILE INI: Halaman untuk mengubah data menu.
// Contoh alamat: /manajer/menu/5, angka 5 adalah ID menu.

import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import MenuForm from "../MenuForm";

export default async function UbahMenuPage({ params }: { params: Promise<{ id: string }> }) {
  // Pastikan hanya Manajer yang bisa membuka halaman ini.
  await requireManajer();

  // Ambil ID menu dari alamat halaman.
  // Pada Next.js terbaru, params harus menggunakan await.
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound();

  // Cari data menu berdasarkan ID. Jika tidak ditemukan, tampilkan halaman 404.
  const menu = await prisma.menu.findUnique({ where: { id } });
  if (!menu) notFound();

  // Ambil daftar kategori dari tabel master untuk pilihan di formulir.
  const kategori = await prisma.menuCategory.findMany({ orderBy: { id: "asc" }, select: { nama: true } });

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ubah Menu</h1>
      <MenuForm
        id={menu.id}
        kategoriOpsi={kategori.map((k) => k.nama)}
        awal={{
          nama: menu.namaMenu,
          kategori: menu.kategori ?? "",
          deskripsi: menu.deskripsi ?? "",
          hargaJual: menu.hargaJual.toString(), // Mengubah nilai Decimal menjadi teks.
        }}
      />
    </>
  );
}