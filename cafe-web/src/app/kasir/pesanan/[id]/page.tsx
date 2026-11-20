// FILE INI: halaman "Struk Pesanan". Alamatnya: /kasir/pesanan/7 (angka 7 = nomor pesanan di database).
// Semua angka dibaca dari pesanan yang tersimpan, TIDAK dihitung ulang dari harga menu sekarang.

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { formatTanggalJam } from "@/lib/format-jam";
import { LABEL_STATUS_PESANAN } from "@/lib/pesanan";
import { prisma } from "@/lib/prisma";
import Struk from "@/components/Struk";
import TombolCetak from "@/components/TombolCetak";

export default async function StrukPesananPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("KASIR"); // satpam: hanya Kasir

  const { id: idMentah } = await params; // di Next.js terbaru, params harus ditunggu dengan await
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound();

  const p = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { menu: { select: { namaMenu: true } } }, orderBy: { id: "asc" } } },
  });
  if (!p) notFound();

  return (
    <>
      {/* "print:hidden" = bagian ini tidak ikut tercetak. Yang tercetak hanya kertas struk. */}
      <h1 className="mb-1 text-2xl font-bold print:hidden">Struk Pesanan {p.nomorPesanan}</h1>
      <p className="mb-6 text-sm text-neutral-600 print:hidden">Status: {LABEL_STATUS_PESANAN[p.status]}</p>

      <Struk
        data={{
          nomorPesanan: p.nomorPesanan,
          tanggal: formatTanggalJam(p.createdAt),
          meja: p.nomorMeja,
          metode: p.metodePembayaran === "TUNAI" ? "Tunai" : "QRIS",
          // "hargaSatuan" dan "subtotalItem" adalah foto saat pesanan dibuat, bukan harga menu hari ini.
          items: p.items.map((i) => ({
            nama: i.menu.namaMenu,
            jumlah: i.jumlah,
            hargaSatuan: formatRupiah(i.hargaSatuan),
            subtotalItem: formatRupiah(i.subtotalItem),
          })),
          subtotal: formatRupiah(p.subtotal),
          service: formatRupiah(p.biayaLayanan),
          pajak: formatRupiah(p.pajak),
          total: formatRupiah(p.total),
        }}
      />

      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3 print:hidden">
        <TombolCetak />
        <Link href="/kasir/pesanan" className="flex h-11 items-center justify-center rounded-lg border border-neutral-800 text-sm font-semibold hover:bg-neutral-100">
          Kembali ke Daftar Pesanan
        </Link>
      </div>
    </>
  );
}