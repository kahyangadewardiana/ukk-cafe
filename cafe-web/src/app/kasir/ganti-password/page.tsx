// FILE INI: halaman "Ganti Password" milik Kasir. Alamatnya: /kasir/ganti-password
// Isinya cuma menampilkan formulir. Yang menjaga pintu (hanya Kasir boleh masuk)
// adalah layout.tsx di folder kasir, dan yang menyimpan password adalah actions.ts.

import { requireRole } from "@/lib/auth";
import GantiPasswordForm from "@/components/GantiPasswordForm";

export default async function KasirGantiPasswordPage() {
  await requireRole("KASIR"); // satpam: bukan Kasir? tidak boleh lihat halaman ini
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ganti Password</h1>
      <GantiPasswordForm />
    </>
  );
}
