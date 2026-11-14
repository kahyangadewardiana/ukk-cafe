// FILE INI: halaman "Ganti Password" milik Manajer. Alamatnya: /manajer/ganti-password
// Isinya sama persis dengan punya Kasir (memakai formulir yang sama).
// Satpam untuk halaman ini ada di layout.tsx folder manajer (hanya Manajer boleh masuk).
// Pintu tombol Simpan juga dijaga lagi di dalam actions.ts.

import GantiPasswordForm from "@/components/GantiPasswordForm";

export default function ManajerGantiPasswordPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ganti Password</h1>
      <GantiPasswordForm />
    </>
  );
}
