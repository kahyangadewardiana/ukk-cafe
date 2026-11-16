// FILE INI: halaman "Tambah Menu". Alamatnya: /manajer/menu/baru
// Isinya hanya formulir kosong. Tombol Simpan ada di MenuForm + actions.ts.

import { requireManajer } from "@/lib/guard";
import MenuForm from "../MenuForm";

export default async function TambahMenuPage() {
  await requireManajer(); // satpam: hanya Manajer
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Tambah Menu</h1>
      <MenuForm awal={{ nama: "", kategori: "", deskripsi: "", hargaJual: "" }} />
    </>
  );
}
