// Halaman Daftar Pesanan untuk Kasir.
// Menampilkan pesanan berdasarkan status dan menyediakan tombol untuk mengelolanya.

import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { LABEL_STATUS_PESANAN, type StatusPesanan } from "@/lib/pesanan";
import { prisma } from "@/lib/prisma";
import { batalkanAction, ubahStatusAction } from "./actions";

// Daftar tab untuk memfilter pesanan berdasarkan status.
const TAB: { nilai: "" | StatusPesanan; label: string }[] = [
  { nilai: "", label: "Semua" },
  { nilai: "BARU", label: "Baru" },
  { nilai: "DIPROSES", label: "Diproses" },
  { nilai: "SELESAI", label: "Selesai" },
  { nilai: "DIBATALKAN", label: "Dibatalkan" },
];

// Mengatur tampilan label untuk setiap status pesanan.
const GAYA_STATUS: Record<StatusPesanan, string> = {
  BARU: "border-black bg-white",
  DIPROSES: "border-black bg-neutral-300",
  SELESAI: "border-black bg-black text-white",
  DIBATALKAN: "border-dashed border-black bg-white text-neutral-600",
};

// Gaya dasar untuk tombol aksi.
const tombol = "rounded-lg border px-3 py-1 text-xs font-semibold ";

export default async function DaftarPesananPage({
  searchParams,
}: {
  // Mengambil status dan pesan dari URL.
  searchParams: Promise<{ status?: string; info?: string; galat?: string }>;
}) {
  // Memastikan hanya Kasir yang dapat membuka halaman ini.
  await requireRole("KASIR");

  const { status = "", info, galat } = await searchParams;

  // Memastikan status yang dipilih sesuai dengan pilihan yang tersedia.
  const filter = (["BARU", "DIPROSES", "SELESAI", "DIBATALKAN"] as const).find((s) => s === status);

  // Mengambil maksimal 100 pesanan terbaru beserta data pembuat dan itemnya.
  const daftar = await prisma.order.findMany({
    where: filter ? { status: filter } : {},
    orderBy: { id: "desc" },
    take: 100,
    include: {
      createdBy: { select: { role: true } },
      items: { include: { menu: { select: { namaMenu: true } } }, orderBy: { id: "asc" } },
    },
  });

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Daftar Pesanan</h1>

      {/* Menampilkan pesan berhasil atau kesalahan. */}
      {info && <div role="status" className="mb-4 border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">{info}</div>}
      {galat && <div role="alert" className="mb-4 border-2 border-black px-3 py-2 text-sm font-semibold">{galat}</div>}

      {/* Tab untuk memilih daftar pesanan berdasarkan status. */}
      <nav className="mb-4 flex gap-2">
        {TAB.map((t) => {
          const aktif = (filter ?? "") === t.nilai;
          return (
            <Link
              key={t.label}
              href={t.nilai ? `/kasir/pesanan?status=${t.nilai}` : "/kasir/pesanan"}
              className={"h-10 rounded-lg border px-4 text-sm font-semibold leading-10 " + (aktif ? "border-black bg-black text-white" : "border-neutral-800 bg-white")}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {/* Tabel untuk menampilkan informasi pesanan. */}
      <table className="w-full border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-xs">
          <tr>
            <th className="px-3 py-3 text-left">No. Pesanan</th>
            <th className="px-3 py-3 text-center">Meja</th>
            <th className="px-3 py-3 text-left">Sumber</th>
            <th className="px-3 py-3 text-left">Item</th>
            <th className="px-3 py-3 text-right">Total</th>
            <th className="px-3 py-3 text-left">Metode</th>
            <th className="px-3 py-3 text-left">Status</th>
            <th className="px-3 py-3 text-left">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {daftar.length === 0 && (
            <tr>
              <td colSpan={8} className="px-3 py-8 text-center text-neutral-600">Belum ada pesanan.</td>
            </tr>
          )}
          {daftar.map((p) => (
            <tr key={p.id} className="border-t border-neutral-300">
              <td className="px-3 py-3 font-semibold">{p.nomorPesanan}</td>
              <td className="px-3 py-3 text-center">{p.nomorMeja}</td>
              {/* Menampilkan asal pesanan, dari Kasir atau aplikasi pelanggan. */}
              <td className="px-3 py-3">{p.createdBy.role === "KASIR" ? "Kasir" : "APK"}</td>
              <td className="px-3 py-3">{p.items.map((i) => `${i.menu.namaMenu} × ${i.jumlah}`).join(", ")}</td>
              <td className="px-3 py-3 text-right">{formatRupiah(p.total)}</td>
              <td className="px-3 py-3">{p.metodePembayaran === "TUNAI" ? "Tunai" : "QRIS"}</td>
              <td className="px-3 py-3">
                <span className={"inline-block border px-2 py-0.5 text-xs font-semibold " + GAYA_STATUS[p.status]}>
                  {LABEL_STATUS_PESANAN[p.status]}
                </span>
              </td>
              <td className="px-3 py-3">
                <div className="flex gap-2">
                  {/* Pesanan baru dapat diproses atau dibatalkan. */}
                  {p.status === "BARU" && (
                    <>
                      <form action={ubahStatusAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="ke" value="DIPROSES" />
                        <input type="hidden" name="tab" value={filter ?? ""} />
                        <button type="submit" className={tombol + "border-black bg-black text-white"}>Proses</button>
                      </form>
                      <form action={batalkanAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="tab" value={filter ?? ""} />
                        <button type="submit" className={tombol + "border-neutral-800 hover:bg-neutral-100"}>Batalkan</button>
                      </form>
                    </>
                  )}

                  {/* Pesanan yang sedang diproses dapat diselesaikan. */}
                  {p.status === "DIPROSES" && (
                    <form action={ubahStatusAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="ke" value="SELESAI" />
                      <input type="hidden" name="tab" value={filter ?? ""} />
                      <button type="submit" className={tombol + "border-black bg-black text-white"}>Selesaikan</button>
                    </form>
                  )}

                  {/* Tombol untuk melihat struk pesanan. */}
                  <Link href={`/kasir/pesanan/${p.id}`} className={tombol + "border-neutral-800 hover:bg-neutral-100"}>Lihat Struk</Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Keterangan aturan perubahan status dan jumlah pesanan yang ditampilkan. */}
      <p className="mt-4 text-xs text-neutral-600">
        * Status berurutan: Baru → Diproses → Selesai (tidak boleh loncat).
        <br />* Batalkan hanya saat status Baru; stok bahan kembali ke stok. Menampilkan 100 pesanan terbaru.
      </p>
    </>
  );
}