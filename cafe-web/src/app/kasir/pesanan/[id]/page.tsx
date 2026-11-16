// Halaman untuk menampilkan struk pesanan.
// Semua informasi harga diambil dari data pesanan saat dibuat,
// sehingga perubahan harga menu tidak mengubah struk lama.

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { formatTanggalJam } from "@/lib/format-jam";
import { LABEL_STATUS_PESANAN } from "@/lib/pesanan";
import { prisma } from "@/lib/prisma";
import Struk from "@/components/Struk";

export default async function StrukPesananPage({ params }: { params: Promise<{ id: string }> }) {
  // Memastikan hanya Kasir yang dapat membuka halaman ini.
  await requireRole("KASIR");

  // Mengambil ID pesanan dari alamat halaman.
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id)) notFound();

  // Mengambil data pesanan beserta daftar menu yang dipesan.
  const p = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { menu: { select: { namaMenu: true } } }, orderBy: { id: "asc" } } },
  });
  if (!p) notFound();

  return (
    <>
      <h1 className="mb-1 text-2xl font-bold">Struk Pesanan {p.nomorPesanan}</h1>
      <p className="mb-6 text-sm text-neutral-600">Status: {LABEL_STATUS_PESANAN[p.status]}</p>

      {/* Mengirim data pesanan ke komponen Struk untuk ditampilkan. */}
      <Struk
        data={{
          nomorPesanan: p.nomorPesanan,
          tanggal: formatTanggalJam(p.createdAt),
          meja: p.nomorMeja,
          metode: p.metodePembayaran === "TUNAI" ? "Tunai" : "QRIS",
          // Menggunakan harga dan subtotal yang tersimpan saat pesanan dibuat.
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

      {/* Tombol untuk kembali ke daftar pesanan. */}
      <div className="mx-auto mt-6 max-w-sm">
        <Link href="/kasir/pesanan" className="flex h-11 items-center justify-center rounded-lg border border-neutral-800 text-sm font-semibold hover:bg-neutral-100">
          Kembali ke Daftar Pesanan
        </Link>
      </div>
    </>
  );
}