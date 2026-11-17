import { formatRupiah } from "@/lib/format";
import { formatTanggalJam } from "@/lib/format-jam";
import BannerSupplier from "@/components/BannerSupplier";
import { requireManajer } from "@/lib/guard";
import { pastikanHargaTerbaru } from "@/lib/supplier-service";
import { hitungHpp, hitungMargin } from "@/lib/hpp";
import { prisma } from "@/lib/prisma";

export default async function LaporanMarginPage() {
  await requireManajer(); // Memastikan hanya Manajer yang bisa membuka halaman.

  // Mengambil harga bahan terbaru dari Supplier. Jika gagal, harga lama tetap digunakan.
  const sinkron = await pastikanHargaTerbaru();

  const [menus, terbaru] = await Promise.all([
    prisma.menu.findMany({
      orderBy: { namaMenu: "asc" },
      include: { resep: { include: { ingredient: true } } },
    }),
    // Mengambil tanggal pembaruan harga bahan yang paling baru.
    prisma.ingredient.aggregate({ _max: { tanggalUpdateHarga: true } }),
  ]);
  const tanggalHarga = terbaru._max.tanggalUpdateHarga;

  return (
    <>
      <BannerSupplier hasil={sinkron} />
      {/* Menampilkan kapan harga bahan terakhir diperbarui. */}
      <p className="mb-4 border border-neutral-300 bg-neutral-100 px-3 py-2 text-xs">
        {tanggalHarga
          ? `Margin memakai harga bahan terakhir (diperbarui ${formatTanggalJam(tanggalHarga)}).`
          : "Belum ada harga bahan yang tercatat, jadi HPP dan Margin belum dapat dihitung."}
      </p>

      <table className="w-full border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-xs">
          <tr>
            <th className="px-3 py-3 text-left">Menu</th>
            <th className="px-3 py-3 text-right">Harga Jual</th>
            <th className="px-3 py-3 text-right">HPP</th>
            <th className="px-3 py-3 text-right">Margin</th>
          </tr>
        </thead>
        <tbody>
          {menus.length === 0 && (
            <tr>
              <td colSpan={4} className="px-3 py-8 text-center text-neutral-600">Belum ada menu.</td>
            </tr>
          )}
          {menus.map((m) => {
            const hpp = hitungHpp(
              m.resep.map((r) => ({
                jumlahBahan: r.jumlahBahan,
                hargaPerSatuanDasar: r.ingredient.hargaPerSatuanDasar,
                punyaHarga: r.ingredient.tanggalUpdateHarga !== null,
              })),
            );
            const margin = hitungMargin(m.hargaJual, hpp);
            return (
              <tr key={m.id} className="border-t border-neutral-300">
                <td className="px-3 py-3 font-semibold">
                  {m.namaMenu}
                  {!m.isActive && <span className="ml-2 text-xs font-normal text-neutral-600">(nonaktif)</span>}
                </td>
                <td className="px-3 py-3 text-right">{formatRupiah(m.hargaJual)}</td>
                <td className="px-3 py-3 text-right">{hpp ? formatRupiah(hpp) : "-"}</td>
                <td className="px-3 py-3 text-right">{margin ? formatRupiah(margin) : "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-4 text-xs text-neutral-600">
        * HPP = jumlah (takaran bahan x harga bahan per satuan dasar). Margin = harga jual − HPP.
        &quot;-&quot; berarti menu belum punya resep atau ada bahan yang belum punya harga.
      </p>
    </>
  );
}