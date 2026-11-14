// SEMENTARA: halaman uji login. Diganti dengan Kelola Bahan (W09) nanti.
import { requireRole } from "@/lib/auth";

export default async function ManajerBahanPage() {
  const user = await requireRole("MANAGER");
  return (
    <>
      <h1 className="text-2xl font-bold">Bahan</h1>
      <p className="mt-2 text-neutral-600">Halo, {user.nama ?? user.username}. Login Manajer berhasil.</p>
    </>
  );
}
