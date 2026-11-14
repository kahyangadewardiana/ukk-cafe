// FILE INI: halaman "Reset Password Pelanggan" milik Kasir. Alamatnya: /kasir/reset-password
// Tugasnya: mengambil daftar pelanggan dari database, lalu menyerahkannya ke ResetTable.

import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalisasiNomorHp } from "@/lib/validation";
import ResetTable from "./ResetTable";

export default async function ResetPasswordPage({
  searchParams,
}: {
  // "searchParams" = tulisan setelah tanda ? di alamat. Contoh: /kasir/reset-password?q=0812
  // Di Next.js terbaru, isinya harus ditunggu dulu dengan await.
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole("KASIR"); // satpam: hanya Kasir yang boleh lihat daftar pelanggan

  const { q } = await searchParams;
  // Rapikan nomor yang diketik (buang spasi dan tanda hubung, +62 jadi 0)
  const kata = normalisasiNomorHp(q ?? "");

  // Ambil pelanggan. Kalau ada kata pencarian, hanya yang nomornya mengandung kata itu.
  // Paling banyak 20 orang, yang baru mendaftar ada di atas.
  const pelanggan = await prisma.user.findMany({
    where: {
      role: "PELANGGAN",
      ...(kata ? { nomorTelepon: { contains: kata } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, nomorTelepon: true, createdAt: true },
  });

  // Ubah tanggal jadi tulisan, misalnya "02 Nov 2026", supaya gampang dikirim ke tabel.
  const baris = pelanggan.map((p) => ({
    id: p.id,
    nomorTelepon: p.nomorTelepon ?? "-",
    terdaftar: p.createdAt.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
  }));

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Reset Password Pelanggan</h1>

      {/* Kotak cari. Ini formulir biasa (GET): hasilnya ditaruh di alamat sebagai ?q=... */}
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
