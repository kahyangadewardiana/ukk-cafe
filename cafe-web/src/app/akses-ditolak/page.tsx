import Link from "next/link";
import { getSessionUser, homePath } from "@/lib/auth";

export default async function AksesDitolakPage() {
  // Mengambil data user dan menentukan halaman tujuan sesuai role.
  const user = await getSessionUser();
  const home = (user && homePath(user.role)) ?? "/login";

  // Halaman untuk menampilkan pesan ketika user tidak memiliki akses.
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-sm rounded-xl border border-neutral-800 p-8 text-center">
        <p className="text-5xl font-bold">403</p>
        <h1 className="mt-2 text-xl font-bold">Akses ditolak</h1>
        <p className="mb-6 mt-1 text-sm text-neutral-600">Peran Anda tidak boleh membuka halaman ini.</p>
        <Link href={home} className="inline-block rounded-lg bg-black px-5 py-2 text-sm font-semibold text-white">
          Kembali
        </Link>
      </div>
    </main>
  );
}
