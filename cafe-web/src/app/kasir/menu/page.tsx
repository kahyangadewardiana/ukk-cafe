// SEMENTARA: halaman uji login. Diganti dengan Daftar Menu (W02) nanti.
// Setiap halaman yang membaca data tetap memanggil requireRole sendiri, jangan hanya
// mengandalkan layout (layout tidak dirender ulang saat berpindah halaman).
import { requireRole } from "@/lib/auth";

export default async function KasirMenuPage() {
  const user = await requireRole("KASIR");
  return (
    <>
      <h1 className="text-2xl font-bold">Daftar Menu</h1>
      <p className="mt-2 text-neutral-600">Halo, {user.nama ?? user.username}. Login Kasir berhasil.</p>
    </>
  );
}
