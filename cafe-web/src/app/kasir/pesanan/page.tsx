// FILE INI: halaman "Daftar Pesanan" milik Kasir. Alamatnya: /kasir/pesanan (wireframe W05)
// Tab status: Semua, Baru, Diproses, Selesai, Dibatalkan (lewat alamat ?status=BARU dst).
// Tombol di kolom Aksi:
//   Baru     -> [Proses] [Batalkan]
//   Diproses -> [Selesaikan]
//   lainnya  -> [Lihat Struk]

import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatRupiah } from "@/lib/format";
import { LABEL_STATUS_PESANAN, type StatusPesanan } from "@/lib/pesanan";
import { prisma } from "@/lib/prisma";
import { batalkanAction, ubahStatusAction } from "./actions";

const TAB: { nilai: "" | StatusPesanan; label: string }[] = [
  { nilai: "", label: "Semua" },
  { nilai: "BARU", label: "Baru" },
  { nilai: "DIPROSES", label: "Diproses" },
  { nilai: "SELESAI", label: "Selesai" },
  { nilai: "DIBATALKAN", label: "Dibatalkan" },
];

// Gaya label status (hitam-putih).
const GAYA_STATUS: Record<StatusPesanan, string> = {
  BARU: "border-black bg-white",
  DIPROSES: "border-black bg-neutral-300",
  SELESAI: "border-black bg-black text-white",
  DIBATALKAN: "border-dashed border-black bg-white text-neutral-600",
};

const tombol = "rounded-lg border px-3 py-1 text-xs font-semibold ";

// Alamat tab status. Kata pencarian ikut dibawa supaya pindah tab tidak menghapus pencarian.
function tautanTab(status: string, kata: string): string {
  const bagian: string[] = [];
  if (status) bagian.push(`status=${status}`);
  if (kata) bagian.push(`q=${encodeURIComponent(kata)}`);
  return bagian.length ? `/kasir/pesanan?${bagian.join("&")}` : "/kasir/pesanan";
}

export default async function DaftarPesananPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; info?: string; galat?: string }>;
}) {
  await requireRole("KASIR"); // satpam: hanya Kasir

  const { status = "", q = "", info, galat } = await searchParams;
  // Hanya terima status yang benar (alamat ngawur dianggap "Semua").
  const filter = (["BARU", "DIPROSES", "SELESAI", "DIBATALKAN"] as const).find((s) => s === status);

  // Kata pencarian: cocok dengan nomor pesanan (KS-0007), nomor meja (angka 1-10), atau nama menu di pesanan itu.
  const kata = q.trim();
  const nomorMeja = /^\d{1,2}$/.test(kata) ? Number(kata) : null;
  const cariAtau = [
    { nomorPesanan: { contains: kata } },
    { items: { some: { menu: { namaMenu: { contains: kata } } } } },
    ...(nomorMeja !== null ? [{ nomorMeja }] : []),
  ];

  const daftar = await prisma.order.findMany({
    where: { ...(filter ? { status: filter } : {}), ...(kata ? { OR: cariAtau } : {}) },
    orderBy: { id: "desc" }, // yang terbaru di atas
    take: 100,
    include: {
      createdBy: { select: { role: true } },
      items: { include: { menu: { select: { namaMenu: true } } }, orderBy: { id: "asc" } },
    },
  });

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Daftar Pesanan</h1>

      {info && <div role="status" className="mb-4 border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">{info}</div>}
      {galat && <div role="alert" className="mb-4 border-2 border-black px-3 py-2 text-sm font-semibold">{galat}</div>}

      {/* Formulir pencarian biasa (GET). Tab status ikut terbawa lewat kotak tersembunyi. */}
      <form className="mb-4 flex items-end gap-3">
        <input type="hidden" name="status" value={filter ?? ""} />
        <div>
          <label htmlFor="q" className="mb-1 block text-xs font-semibold">Cari pesanan</label>
          <input id="q" name="q" defaultValue={q} placeholder="No. pesanan, nomor meja, atau nama menu" className="h-10 w-80 rounded-lg border border-neutral-800 px-3 text-sm" />
        </div>
        <button type="submit" className="h-10 rounded-lg border border-neutral-800 px-5 text-sm font-semibold hover:bg-neutral-100">Cari</button>
        {kata && (
          <Link href={filter ? `/kasir/pesanan?status=${filter}` : "/kasir/pesanan"} className="flex h-10 items-center px-2 text-sm underline">Hapus pencarian</Link>
        )}
      </form>

      <nav className="mb-4 flex gap-2">
        {TAB.map((t) => {
          const aktif = (filter ?? "") === t.nilai;
          return (
            <Link
              key={t.label}
              href={tautanTab(t.nilai, kata)}
              className={"h-10 rounded-lg border px-4 text-sm font-semibold leading-10 " + (aktif ? "border-black bg-black text-white" : "border-neutral-800 bg-white")}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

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
              <td colSpan={8} className="px-3 py-8 text-center text-neutral-600">{kata ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan."}</td>
            </tr>
          )}
          {daftar.map((p) => (
            <tr key={p.id} className="border-t border-neutral-300">
              <td className="px-3 py-3 font-semibold">{p.nomorPesanan}</td>
              <td className="px-3 py-3 text-center">{p.nomorMeja}</td>
              {/* Pesanan buatan Kasir = "Kasir". Selain itu (dibuat Pelanggan) = "APK". */}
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
                  {p.status === "DIPROSES" && (
                    <form action={ubahStatusAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="ke" value="SELESAI" />
                      <input type="hidden" name="tab" value={filter ?? ""} />
                      <button type="submit" className={tombol + "border-black bg-black text-white"}>Selesaikan</button>
                    </form>
                  )}
                  {/* Struk bisa dilihat untuk pesanan apa pun. */}
                  <Link href={`/kasir/pesanan/${p.id}`} className={tombol + "border-neutral-800 hover:bg-neutral-100"}>Lihat Struk</Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-4 text-xs text-neutral-600">
        * Status berurutan: Baru → Diproses → Selesai (tidak boleh loncat).
        <br />* Batalkan hanya saat status Baru; stok bahan kembali ke stok. Menampilkan 100 pesanan terbaru.
      </p>
    </>
  );
}