// FILE INI: halaman "Ubah Menu". Alamatnya: /manajer/menu/5 (angka 5 = nomor menu).

import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import MenuForm from "../MenuForm";

export default async function UbahMenuPage({ params }: { params: Promise<{ id: string }> }) {
  await requireManajer(); // satpam: hanya Manajer

  // Di Next.js terbaru, "params" harus ditunggu dulu dengan await.
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound();

  const menu = await prisma.menu.findUnique({ where: { id } });
  if (!menu) notFound();

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ubah Menu</h1>
      <MenuForm
        id={menu.id}
        awal={{
          nama: menu.namaMenu,
          kategori: menu.kategori ?? "",
          deskripsi: menu.deskripsi ?? "",
          hargaJual: menu.hargaJual.toString(), // Decimal -> tulisan
        }}
      />
    </>
  );
}