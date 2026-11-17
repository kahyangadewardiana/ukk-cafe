// FILE INI: Halaman untuk menambahkan menu baru.
// Formulir masih kosong. Proses penyimpanan diatur oleh MenuForm dan actions.ts.

import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import MenuForm from "../MenuForm";

export default async function TambahMenuPage() {
  // Pastikan hanya Manajer yang bisa membuka halaman ini.
  await requireManajer();

  // Ambil daftar kategori dari tabel master untuk pilihan di formulir.
  const kategori = await prisma.menuCategory.findMany({ orderBy: { id: "asc" }, select: { nama: true } });
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Tambah Menu</h1>
      <MenuForm awal={{ nama: "", kategori: "", deskripsi: "", hargaJual: "" }} kategoriOpsi={kategori.map((k) => k.nama)} />
    </>
  );
}