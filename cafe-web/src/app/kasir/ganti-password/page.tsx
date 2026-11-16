// Halaman untuk menampilkan formulir ganti password Kasir.

import { requireRole } from "@/lib/auth";
import GantiPasswordForm from "@/components/GantiPasswordForm";

export default async function KasirGantiPasswordPage() {
  // Memastikan hanya user dengan role KASIR yang dapat mengakses halaman.
  await requireRole("KASIR");

  // Menampilkan judul halaman dan formulir ganti password.
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ganti Password</h1>
      <GantiPasswordForm />
    </>
  );
}