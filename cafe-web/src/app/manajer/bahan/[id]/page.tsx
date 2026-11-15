// FILE INI: halaman "Ubah Bahan". Alamatnya: /manajer/bahan/5 (angka 5 = nomor bahan).
// Tugasnya: ambil data bahan itu dari database, lalu isikan ke formulir.

import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import BahanForm from "../BahanForm";

export default async function UbahBahanPage({
  params,
}: {
  // "params" = bagian alamat yang berubah-ubah (di sini: nomor bahan).
  // Di Next.js terbaru, isinya harus ditunggu dulu dengan await.
  params: Promise<{ id: string }>;
}) {
  await requireManajer(); // satpam: hanya Manajer

  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound(); // alamat ngawur -> halaman "tidak ditemukan"

  // Ambil bahan beserta hitungan: dipakai di berapa resep, dan berapa catatan stok masuk.
  const bahan = await prisma.ingredient.findUnique({
    where: { id },
    include: { _count: { select: { resep: true, stokMasuk: true } } },
  });
  if (!bahan) notFound(); // nomor tidak ada di database

  // Satuan dikunci kalau bahan sudah dipakai (lihat alasannya di actions.ts).
  const sudahDipakai = bahan._count.resep + bahan._count.stokMasuk > 0;

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ubah Bahan</h1>
      <BahanForm
        id={bahan.id}
        awal={{
          nama: bahan.namaBahan,
          satuanDasar: bahan.satuanDasar,
          stokMinimum: bahan.stokMinimum.toString(), // Decimal -> tulisan
        }}
        satuanTerkunci={sudahDipakai}
      />
    </>
  );
}
