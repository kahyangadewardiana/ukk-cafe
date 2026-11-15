// FILE INI: halaman "Stok Masuk" milik Manajer. Alamatnya: /manajer/stok-masuk
// Kiri: formulir catat stok masuk. Kanan: riwayat stok masuk (sesuai wireframe W13).
// Bisa dibuka dengan /manajer/stok-masuk?bahan=5 supaya bahan nomor 5 langsung terpilih.

import { formatAngka, formatTanggal, hariIniWib } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import StokMasukForm from "./StokMasukForm";

export default async function StokMasukPage({
  searchParams,
}: {
  // "searchParams" = bagian alamat setelah tanda tanya. Di Next.js terbaru harus ditunggu dengan await.
  searchParams: Promise<{ bahan?: string }>;
}) {
  await requireManajer(); // satpam: hanya Manajer

  const { bahan: bahanMentah } = await searchParams;

  const [semuaBahan, riwayat] = await Promise.all([
    prisma.ingredient.findMany({ orderBy: { namaBahan: "asc" }, select: { id: true, namaBahan: true, satuanDasar: true } }),
    // 50 catatan terbaru. Yang tanggalnya paling baru di atas.
    prisma.stockEntry.findMany({
      orderBy: [{ tanggalMasuk: "desc" }, { id: "desc" }],
      take: 50,
      include: { ingredient: { select: { namaBahan: true, satuanDasar: true } } },
    }),
  ]);

  // Pilihan awal dari alamat: hanya dipakai kalau nomornya benar-benar ada.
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
              // key berubah kalau bahan di alamat berubah -> formulir dibuat baru dengan pilihan yang benar.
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
