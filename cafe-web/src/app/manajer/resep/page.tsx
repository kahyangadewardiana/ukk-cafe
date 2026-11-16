// Halaman utama Kelola Resep di alamat /manajer/resep.
// Mengarahkan Manajer ke resep menu pertama jika tersedia.

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export default async function ResepIndexPage() {
  // Pastikan hanya Manajer yang dapat mengakses halaman ini.
  await requireManajer();

  // Ambil menu pertama berdasarkan urutan nama.
  const pertama = await prisma.menu.findFirst({ orderBy: { namaMenu: "asc" }, select: { id: true } });
  if (pertama) redirect(`/manajer/resep/${pertama.id}`);

  // Tampilkan petunjuk jika belum ada menu.
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Kelola Resep</h1>
      <p className="text-sm">
        Belum ada menu. Buat menu dulu di{" "}
        <Link href="/manajer/menu/baru" className="font-semibold underline">
          Tambah Menu
        </Link>
        .
      </p>
    </>
  );
}