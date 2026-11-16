// Halaman untuk mengubah data menu berdasarkan ID.

import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import MenuForm from "../MenuForm";

export default async function UbahMenuPage({ params }: { params: Promise<{ id: string }> }) {
  // Pastikan hanya Manajer yang dapat mengakses halaman ini.
  await requireManajer();

  // Ambil ID menu dari URL.
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound();

  // Ambil data menu berdasarkan ID.
  const menu = await prisma.menu.findUnique({ where: { id } });
  if (!menu) notFound();

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ubah Menu</h1>
      {/* Isi formulir dengan data menu yang dipilih. */}
      <MenuForm
        id={menu.id}
        awal={{
          nama: menu.namaMenu,
          kategori: menu.kategori ?? "",
          deskripsi: menu.deskripsi ?? "",
          hargaJual: menu.hargaJual.toString(),
        }}
      />
    </>
  );
}