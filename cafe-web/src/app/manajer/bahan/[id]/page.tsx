// Halaman untuk mengubah data bahan berdasarkan ID.

import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import BahanForm from "../BahanForm";

export default async function UbahBahanPage({
  params,
}: {
  // Menerima ID bahan dari alamat halaman.
  params: Promise<{ id: string }>;
}) {
  // Pastikan hanya Manajer yang dapat mengakses halaman ini.
  await requireManajer();

  // Ambil dan validasi ID bahan dari URL.
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound();

  // Ambil data bahan beserta jumlah resep dan catatan stok masuk.
  const bahan = await prisma.ingredient.findUnique({
    where: { id },
    include: { _count: { select: { resep: true, stokMasuk: true } } },
  });
  if (!bahan) notFound();

  // Kunci satuan jika bahan sudah digunakan.
  const sudahDipakai = bahan._count.resep + bahan._count.stokMasuk > 0;

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ubah Bahan</h1>
      {/* Isi formulir dengan data bahan yang dipilih. */}
      <BahanForm
        id={bahan.id}
        awal={{
          nama: bahan.namaBahan,
          satuanDasar: bahan.satuanDasar,
          stokMinimum: bahan.stokMinimum.toString(),
        }}
        satuanTerkunci={sudahDipakai}
      />
    </>
  );
}