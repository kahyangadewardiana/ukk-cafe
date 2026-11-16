// Halaman Buat Pesanan untuk Kasir.
// Mengambil daftar menu dan mengirimkannya ke formulir pesanan.

import { requireRole } from "@/lib/auth";
import { ambilMenuUntukKasir } from "@/lib/menu-kasir";
import BuatPesananForm from "./BuatPesananForm";

export default async function BuatPesananPage() {
  // Memastikan hanya Kasir yang dapat membuka halaman ini.
  await requireRole("KASIR");

  // Mengambil daftar menu yang tersedia untuk Kasir.
  const menus = await ambilMenuUntukKasir();

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Buat Pesanan</h1>
      {/* Menampilkan formulir pemilihan menu dan pembuatan pesanan. */}
      <BuatPesananForm menus={menus} />
    </>
  );
}