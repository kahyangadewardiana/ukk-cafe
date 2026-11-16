// Halaman Stok Masuk untuk Manajer.
// Menampilkan formulir pencatatan dan riwayat stok masuk.
// Bahan bisa dipilih otomatis melalui parameter URL ?bahan=5.

import { formatAngka, formatTanggal, hariIniWib } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import StokMasukForm from "./StokMasukForm";

export default async function StokMasukPage({
  searchParams,
}: {
  // Mengambil parameter dari alamat URL.
  searchParams: Promise<{ bahan?: string }>;
}) {
  // Memastikan halaman hanya bisa dibuka oleh Manajer.
  await requireManajer();

  const { bahan: bahanMentah } = await searchParams;

  const [semuaBahan, riwayat] = await Promise.all([
    prisma.ingredient.findMany({ orderBy: { namaBahan: "asc" }, select: { id: true, namaBahan: true, satuanDasar: true } }),
    // Mengambil 50 catatan stok masuk terbaru.
    prisma.stockEntry.findMany({
      orderBy: [{ tanggalMasuk: "desc" }, { id: "desc" }],
      take: 50,
      include: { ingredient: { select: { namaBahan: true, satuanDasar: true } } },
    }),
  ]);

  // Memilih bahan awal jika ID dari URL tersedia di database.
  const bahanAwal = semuaBahan.some((b) => String(b.id) === bahanMentah) ? (bahanMentah as string) : "";

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Stok Masuk</h1>

      {semuaBahan.length === 0 ? (
        <p className="text-sm">Belum ada bahan. Daftarkan bahan dulu di menu Bahan.</p>
      ) : (
        <div className="flex items-start gap-6">
          <div className="w-96 shrink-0">
            <StokMasukForm
              // Membuat ulang formulir jika pilihan bahan awal berubah.
              key={bahanAwal}
              bahan={semuaBahan.map((b) => ({ id: b.id, nama: b.namaBahan, satuan: b.satuanDasar }))}
              bahanAwal={bahanAwal}
              tanggalAwal={hariIniWib()}
            />
          </div>

          <section className="flex-1 rounded-xl border border-neutral-800 p-6">
            <h2 className="mb-4 text-lg font-bold">Riwayat Stok Masuk</h2>
            <table className="w-full border border-neutral-800 text-sm">
              <thead className="bg-neutral-200 text-xs">
                <tr>
                  <th className="px-3 py-3 text-left">Tanggal</th>
                  <th className="px-3 py-3 text-left">Bahan</th>
                  <th className="px-3 py-3 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {riwayat.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-8 text-center text-neutral-600">
                      Belum ada stok masuk.
                    </td>
                  </tr>
                )}
                {riwayat.map((r) => (
                  <tr key={r.id} className="border-t border-neutral-300">
                    <td className="px-3 py-3">{formatTanggal(r.tanggalMasuk)}</td>
                    <td className="px-3 py-3 font-semibold">{r.ingredient.namaBahan}</td>
                    <td className="px-3 py-3 text-right">
                      {formatAngka(r.jumlah)} {r.ingredient.satuanDasar}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-neutral-600">Menampilkan 50 catatan terbaru.</p>
          </section>
        </div>
      )}
    </>
  );
}