 // Halaman untuk menampilkan formulir tambah bahan.

import { requireManajer } from "@/lib/guard";
import BahanForm from "../BahanForm";

export default async function TambahBahanPage() {
  // Pastikan hanya Manajer yang dapat mengakses halaman ini.
  await requireManajer();
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Tambah Bahan</h1>
      {/* Tampilkan formulir kosong dengan satuan awal gram dan stok minimum 0. */}
      <BahanForm awal={{ nama: "", satuanDasar: "g", stokMinimum: "0" }} />
    </>
  );
}