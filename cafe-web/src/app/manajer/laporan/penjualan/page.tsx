import { formatAngka, formatRupiah, formatTanggal, hariIniWib } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import { bacaRentang } from "@/lib/laporan";
import { prisma } from "@/lib/prisma";
import { formatSen, parseSkala, SKALA_UANG } from "@/lib/uang";

export default async function LaporanPenjualanPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  // Pastikan hanya Manajer yang bisa membuka laporan.
  await requireManajer();

  // Ambil tanggal dari URL dan periksa apakah rentangnya valid.
  const { dari, sampai } = await searchParams;
  const hasil = bacaRentang(dari, sampai, hariIniWib());
  const { rentang } = hasil; // Jika tanggal tidak valid, gunakan periode bawaan.

  // Kelompokkan penjualan berdasarkan menu.
  // Pesanan yang dibatalkan tidak ikut dihitung.
  const kelompok = await prisma.orderItem.groupBy({
    by: ["menuId"],
    where: { order: { status: { not: "DIBATALKAN" }, createdAt: { gte: rentang.awal, lt: rentang.akhir } } },
    _sum: { jumlah: true, subtotalItem: true },
  });

  // Ambil nama menu berdasarkan ID menu yang muncul dalam penjualan.
  const menus = await prisma.menu.findMany({
    where: { id: { in: kelompok.map((k) => k.menuId) } },
    select: { id: true, namaMenu: true },
  });
  const namaMenu = new Map(menus.map((m) => [m.id, m.namaMenu]));

  // Susun data penjualan dan urutkan dari jumlah terjual terbanyak.
  // Jika jumlahnya sama, urutkan berdasarkan nama menu.
  const baris = kelompok
    .map((k) => ({
      nama: namaMenu.get(k.menuId) ?? `Menu ${k.menuId}`,
      jumlah: k._sum.jumlah ?? 0,
      pendapatan: k._sum.subtotalItem,
    }))
    .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));

  // Hitung total semua menu yang terjual.
  const totalJumlah = baris.reduce((s, b) => s + b.jumlah, 0);
  // Hitung total pendapatan menggunakan bilangan bulat dalam satuan sen agar hasilnya akurat.
  const totalPendapatan = baris.reduce((s, b) => s + (b.pendapatan ? parseSkala(b.pendapatan, SKALA_UANG) : 0n), 0n);

  return (
    <>
      {/* Form untuk memilih periode laporan. Tanggal dikirim melalui URL saat tombol ditekan. */}
      <form className="mb-2 flex items-end gap-4">
        <div>
          <label htmlFor="dari" className="mb-1 block text-xs font-semibold">Dari tanggal</label>
          <input id="dari" name="dari" type="date" defaultValue={rentang.dari} className="h-10 w-52 rounded-lg border border-neutral-800 px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="sampai" className="mb-1 block text-xs font-semibold">Sampai tanggal</label>
          <input id="sampai" name="sampai" type="date" defaultValue={rentang.sampai} className="h-10 w-52 rounded-lg border border-neutral-800 px-3 text-sm" />
        </div>
        <button type="submit" className="h-10 rounded-lg bg-black px-6 text-sm font-semibold text-white">Terapkan</button>
      </form>
      {!hasil.ok && <p role="alert" className="mb-2 text-xs font-semibold">{hasil.pesan}. Menampilkan periode bawaan.</p>}
      <p className="mb-4 text-xs text-neutral-600">
        Periode: {formatTanggal(new Date(`${rentang.dari}T00:00:00+07:00`))} sampai {formatTanggal(new Date(`${rentang.sampai}T00:00:00+07:00`))}
      </p>

      <table className="w-full border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-xs">
          <tr>
            <th className="px-3 py-3 text-left">Menu</th>
            <th className="px-3 py-3 text-right">Jumlah Terjual</th>
            <th className="px-3 py-3 text-right">Pendapatan (subtotal item)</th>
          </tr>
        </thead>
        <tbody>
          {baris.length === 0 && (
            <tr>
              <td colSpan={3} className="px-3 py-8 text-center text-neutral-600">Belum ada penjualan pada periode ini.</td>
            </tr>
          )}
          {baris.map((b) => (
            <tr key={b.nama} className="border-t border-neutral-300">
              <td className="px-3 py-3 font-semibold">{b.nama}</td>
              <td className="px-3 py-3 text-right">{formatAngka(b.jumlah)}</td>
              <td className="px-3 py-3 text-right">{b.pendapatan ? formatRupiah(b.pendapatan) : "-"}</td>
            </tr>
          ))}
          {baris.length > 0 && (
            <tr className="border-t-2 border-neutral-800 bg-neutral-100 font-bold">
              <td className="px-3 py-3">Total</td>
              <td className="px-3 py-3 text-right">{formatAngka(totalJumlah)}</td>
              <td className="px-3 py-3 text-right">{formatSen(totalPendapatan)}</td>
            </tr>
          )}
        </tbody>
      </table>

      <p className="mt-4 text-xs text-neutral-600">
        * Pesanan yang dibatalkan tidak dihitung. Pendapatan dihitung dari harga saat pesanan dibuat, tanpa service dan pajak.
      </p>
    </>
  );
}