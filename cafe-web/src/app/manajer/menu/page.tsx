// Daftar semua menu + HPP + Margin + status (sesuai wireframe W11).

import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import { hitungHpp, hitungMargin } from "@/lib/hpp";
import { hitungStatusMenu, LABEL_STATUS, type StatusMenu } from "@/lib/menu-status";
import { prisma } from "@/lib/prisma";
import { ubahStatusMenuAction } from "./actions";
import HapusMenuButton from "./HapusMenuButton";

// Gaya label status (hitam-putih): Tersedia = putih, Habis = abu-abu, Nonaktif = hitam, Belum ada resep = putus-putus.
const GAYA_STATUS: Record<StatusMenu, string> = {
  TERSEDIA: "border-black bg-white",
  HABIS: "border-black bg-neutral-300",
  NONAKTIF: "border-black bg-black text-white",
  BELUM_ADA_RESEP: "border-dashed border-black bg-white",
};

export default async function KelolaMenuPage({
  searchParams,
}: {
  // "info" / "galat" = pesan hasil tombol Hapus (dibawa lewat alamat).
  searchParams: Promise<{ info?: string; galat?: string }>;
}) {
  await requireManajer(); // satpam: hanya Manajer
  const { info, galat } = await searchParams;

  // Ambil semua menu beserta resepnya dan bahan di tiap resep (untuk hitung HPP dan status).
  const daftar = await prisma.menu.findMany({
    orderBy: { namaMenu: "asc" },
    // "_count.itemPesanan" = berapa kali menu ini sudah masuk pesanan (menentukan boleh dihapus atau tidak).
    include: { resep: { include: { ingredient: true } }, _count: { select: { itemPesanan: true } } },
  });

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kelola Menu</h1>
        <Link href="/manajer/menu/baru" className="flex h-10 items-center rounded-lg bg-black px-5 text-sm font-semibold text-white">
          + Tambah Menu
        </Link>
      </div>

      {info && <div role="status" className="mb-4 border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">{info}</div>}
      {galat && <div role="alert" className="mb-4 border-2 border-black px-3 py-2 text-sm font-semibold">{galat}</div>}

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
            // HPP = jumlah (takaran x harga bahan). Kalau ada bahan belum punya harga -> null (tampil "-").
            const hpp = hitungHpp(
              m.resep.map((r) => ({
                jumlahBahan: r.jumlahBahan,
                hargaPerSatuanDasar: r.ingredient.hargaPerSatuanDasar,
                punyaHarga: r.ingredient.tanggalUpdateHarga !== null,
              })),
            );
            const margin = hitungMargin(m.hargaJual, hpp); // Margin = harga jual - HPP

            // Status: Nonaktif / Belum ada resep / Habis / Tersedia.
            const status = hitungStatusMenu(
              m.isActive,
              m.resep.map((r) => ({ jumlahBahan: Number(r.jumlahBahan), stokBahan: Number(r.ingredient.stok) })),
            );

            return (
              <tr key={m.id} className="border-t border-neutral-300">
                {/* Kotak abu-abu = tempat gambar menu (sesuai soal: placeholder gambar). */}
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
                    {/* Tombol ini sebenarnya formulir kecil yang mengirim "nomor menu" ke server. */}
                    <form action={ubahStatusMenuAction}>
                      <input type="hidden" name="id" value={m.id} />
                      <button type="submit" className="rounded-lg border border-neutral-800 px-3 py-1 text-xs font-semibold hover:bg-neutral-100">
                        {m.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </form>
                    {/* Hapus hanya muncul untuk menu yang belum pernah dipesan. */}
                    {m._count.itemPesanan === 0 && <HapusMenuButton id={m.id} nama={m.namaMenu} />}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-4 text-xs text-neutral-600">
        * Menu yang sudah pernah dipesan tidak dapat dihapus (gunakan Nonaktifkan). Menu tanpa resep tidak dapat dipesan. Menu nonaktif tidak dapat dipesan, pesanan yang sudah ada tetap diproses.
        <br />* HPP dan Margin tampil &quot;-&quot; kalau ada bahan di resep yang belum punya harga (harga datang dari Supplier).
      </p>
    </>
  );
}