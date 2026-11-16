// Halaman untuk menampilkan daftar pelanggan dan fitur pencarian nomor HP.

import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalisasiNomorHp } from "@/lib/validation";
import ResetTable from "./ResetTable";

export default async function ResetPasswordPage({
  searchParams,
}: {
  // Parameter pencarian dari URL.
  searchParams: Promise<{ q?: string }>;
}) {
  // Memastikan hanya Kasir yang dapat mengakses halaman.
  await requireRole("KASIR");

  // Mengambil dan menormalisasi kata pencarian.
  const { q } = await searchParams;
  const kata = normalisasiNomorHp(q ?? "");

  // Mengambil maksimal 20 pelanggan berdasarkan pencarian terbaru.
  const pelanggan = await prisma.user.findMany({
    where: {
      role: "PELANGGAN",
      ...(kata ? { nomorTelepon: { contains: kata } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, nomorTelepon: true, createdAt: true },
  });

  // Mengubah data pelanggan agar sesuai dengan format tabel.
  const baris = pelanggan.map((p) => ({
    id: p.id,
    nomorTelepon: p.nomorTelepon ?? "-",
    terdaftar: p.createdAt.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
  }));

  // Menampilkan formulir pencarian dan tabel pelanggan.
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Reset Password Pelanggan</h1>

      {/* Formulir pencarian pelanggan berdasarkan nomor HP. */}
      <form action="/kasir/reset-password" method="get" className="mb-6 flex max-w-xl items-end gap-3">
        <div className="flex-1">
          <label htmlFor="q" className="mb-1 block text-xs font-semibold">
            Cari pelanggan (nomor HP)
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q ?? ""}
            className="h-10 w-full rounded-lg border border-neutral-800 px-3 text-sm outline-none focus:ring-2 focus:ring-black"
          />
        </div>
        <button type="submit" className="h-10 rounded-lg border border-neutral-800 px-5 text-sm font-semibold">
          Cari
        </button>
      </form>

      <ResetTable baris={baris} />
    </>
  );
}