// FILE INI: halaman "Kelola Resep" tanpa nomor menu. Alamatnya: /manajer/resep
// Tugasnya cuma satu: lempar ke resep menu pertama. Kalau belum ada menu, tampilkan petunjuk.

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export default async function ResepIndexPage() {
  await requireManajer(); // satpam: hanya Manajer

  const pertama = await prisma.menu.findFirst({ orderBy: { namaMenu: "asc" }, select: { id: true } });
  if (pertama) redirect(`/manajer/resep/${pertama.id}`);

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
