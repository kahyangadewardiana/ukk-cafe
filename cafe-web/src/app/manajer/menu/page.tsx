import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import BannerSupplier from "@/components/BannerSupplier";
import { requireManajer } from "@/lib/guard";
import { pastikanHargaTerbaru } from "@/lib/supplier-service";
import { hitungHpp, hitungMargin } from "@/lib/hpp";
import { hitungStatusMenu, LABEL_STATUS, type StatusMenu } from "@/lib/menu-status";
import { prisma } from "@/lib/prisma";
import { ubahStatusMenuAction } from "./actions";

// Mengatur tampilan label untuk setiap status menu.
const GAYA_STATUS: Record<StatusMenu, string> = {
  TERSEDIA: "border-black bg-white",
  HABIS: "border-black bg-neutral-300",
  NONAKTIF: "border-black bg-black text-white",
  BELUM_ADA_RESEP: "border-dashed border-black bg-white",
};

export default async function KelolaMenuPage() {
  await requireManajer(); // Memastikan hanya Manajer yang bisa membuka halaman.

  // Mengambil harga bahan terbaru dari Supplier. Jika gagal, harga lama tetap digunakan.
  const sinkron = await pastikanHargaTerbaru();

  // Mengambil semua menu beserta resep dan bahan yang digunakan.
  const daftar = await prisma.menu.findMany({
    orderBy: { namaMenu: "asc" },
    include: { resep: { include: { ingredient: true } } },
  });

  return (
    <>
      <BannerSupplier hasil={sinkron} />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kelola Menu</h1>
        <Link href="/manajer/menu/baru" className="flex h-10 items-center rounded-lg bg-black px-5 text-sm font-semibold text-white">
          + Tambah Menu
        </Link>
      </div>

      <table className="w-full border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-xs">
          <tr>
            <th className="px-3 py-3 text-left">Gambar</th>
            <th className="px-3 py-3 text-left">Nama Menu</th>
            <th className="px-3 py-3 text-left">Kategori</th>
            <th className="px-3 py-3 text-right">Harga Jual</th>
            <th className="px-3 py-3 text-right">HPP</th>
            <th className="px-3 py-3 text-right">Margin</th>
            <th className="px-3 py-3 text-left">Resep</th>
            <th className="px-3 py-3 text-left">Status</th>
            <th className="px-3 py-3 text-left">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {daftar.length === 0 && (
            <tr>
              <td colSpan={9} className="px-3 py-8 text-center text-neutral-600">
                Belum ada menu. Klik &quot;+ Tambah Menu&quot; untuk mulai.
              </td>
            </tr>
          )}

          {daftar.map((m) => {
            // Menghitung HPP dari takaran dan harga setiap bahan.
            // Jika ada bahan yang belum punya harga, HPP tidak dapat dihitung.
            const hpp = hitungHpp(
              m.resep.map((r) => ({
                jumlahBahan: r.jumlahBahan,
                hargaPerSatuanDasar: r.ingredient.hargaPerSatuanDasar,
                punyaHarga: r.ingredient.tanggalUpdateHarga !== null,
              })),
            );
            const margin = hitungMargin(m.hargaJual, hpp); // Menghitung selisih harga jual dan HPP.

            // Menentukan status menu berdasarkan kondisi dan stok bahan.
            const status = hitungStatusMenu(
              m.isActive,
              m.resep.map((r) => ({ jumlahBahan: Number(r.jumlahBahan), stokBahan: Number(r.ingredient.stok) })),
            );

            return (
              <tr key={m.id} className="border-t border-neutral-300">
                {/* Tempat untuk menampilkan gambar menu. */}
                <td className="px-3 py-2">
                  <div className="h-10 w-10 bg-neutral-300" />
                </td>
                <td className="px-3 py-3 font-semibold">{m.namaMenu}</td>
                <td className="px-3 py-3">{m.kategori ?? "-"}</td>
                <td className="px-3 py-3 text-right">{formatRupiah(m.hargaJual)}</td>
                <td className="px-3 py-3 text-right">{hpp ? formatRupiah(hpp) : "-"}</td>
                <td className="px-3 py-3 text-right">{margin ? formatRupiah(margin) : "-"}</td>
                <td className="px-3 py-3">{m.resep.length === 0 ? "Belum ada" : `${m.resep.length} bahan`}</td>
                <td className="px-3 py-3">
                  <span className={"inline-block border px-2 py-0.5 text-xs font-semibold " + GAYA_STATUS[status]}>
                    {LABEL_STATUS[status]}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex gap-2">
                    <Link href={`/manajer/menu/${m.id}`} className="rounded-lg border border-neutral-800 px-3 py-1 text-xs font-semibold hover:bg-neutral-100">
                      Ubah
                    </Link>
                    <Link href={`/manajer/resep/${m.id}`} className="rounded-lg border border-neutral-800 px-3 py-1 text-xs font-semibold hover:bg-neutral-100">
                      Resep
                    </Link>
                    {/* Formulir ini mengirim ID menu ke server untuk mengubah statusnya. */}
                    <form action={ubahStatusMenuAction}>
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className="rounded-lg border border-neutral-800 px-3 py-1 text-xs font-semibold hover:bg-neutral-100">
                        {m.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-4 text-xs text-neutral-600">
        * Menu tanpa resep tidak dapat dipesan. Menu nonaktif tidak dapat dipesan, pesanan yang sudah ada tetap diproses.
        <br />* HPP dan Margin tampil &quot;-&quot; kalau ada bahan di resep yang belum punya harga (harga datang dari Supplier).
      </p>
    </>
  );
}