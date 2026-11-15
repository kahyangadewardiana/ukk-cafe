// FILE INI: halaman "Tambah Bahan". Alamatnya: /manajer/bahan/baru
// Isinya hanya formulir kosong. Tombol Simpan ada di BahanForm + actions.ts.

import { requireManajer } from "@/lib/guard";
import BahanForm from "../BahanForm";

export default async function TambahBahanPage() {
  await requireManajer(); // satpam: hanya Manajer
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Tambah Bahan</h1>
      {/* Kolom dibiarkan kosong. Satuan awal "g", batas minimum awal 0 (sesuai soal). */}
      <BahanForm awal={{ nama: "", satuanDasar: "g", stokMinimum: "0" }} />
    </>
  );
}
