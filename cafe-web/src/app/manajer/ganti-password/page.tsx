// Halaman untuk menampilkan formulir ganti password Manajer.

import GantiPasswordForm from "@/components/GantiPasswordForm";

export default function ManajerGantiPasswordPage() {
  // Menampilkan judul halaman dan formulir ganti password.
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ganti Password</h1>
      <GantiPasswordForm />
    </>
  );
}