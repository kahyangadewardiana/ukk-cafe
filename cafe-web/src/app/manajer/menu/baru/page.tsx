// Halaman untuk menampilkan formulir tambah menu.

import { requireManajer } from "@/lib/guard";
import MenuForm from "../MenuForm";

export default async function TambahMenuPage() {
  // Pastikan hanya Manajer yang dapat mengakses halaman ini.
  await requireManajer();
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Tambah Menu</h1>
      {/* Tampilkan formulir kosong untuk menambahkan menu. */}
      <MenuForm awal={{ nama: "", kategori: "", deskripsi: "", hargaJual: "" }} />
    </>
  );
}