// Halaman Daftar Menu untuk Kasir.
// Kasir hanya melihat gambar, nama, kategori, harga jual, dan status menu.
// Kasir tidak dapat melihat resep, HPP, atau margin.

import { requireRole } from "@/lib/auth";
import { ambilMenuUntukKasir } from "@/lib/menu-kasir";
import { formatRupiah } from "@/lib/format";
import { LABEL_STATUS, type StatusMenu } from "@/lib/menu-status";

// Mengatur tampilan berdasarkan status menu.
const GAYA_STATUS: Record<StatusMenu, string> = {
  TERSEDIA: "border-black bg-white",
  HABIS: "border-black bg-neutral-300",
  NONAKTIF: "border-black bg-black text-white",
  BELUM_ADA_RESEP: "border-dashed border-black bg-white",
};

export default async function DaftarMenuKasirPage({
  searchParams,
}: {
  // Mengambil kata pencarian dan kategori dari URL.
  searchParams: Promise<{ q?: string; kategori?: string }>;
}) {
  // Memastikan hanya Kasir yang dapat membuka halaman ini.
  await requireRole("KASIR");

  // Mengambil nilai pencarian dan kategori dari URL.
  const { q = "", kategori = "" } = await searchParams;
  const semua = await ambilMenuUntukKasir();

  // Mengambil daftar kategori tanpa data yang sama.
  const daftarKategori = [...new Set(semua.map((m) => m.kategori).filter((k): k is string => !!k))];

  // Menampilkan menu sesuai kata pencarian dan kategori.
  const cari = q.trim().toLowerCase();
  const tampil = semua.filter(
    (m) => (cari === "" || m.nama.toLowerCase().includes(cari)) && (kategori === "" || m.kategori === kategori),
  );

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Daftar Menu</h1>

      {/* Form untuk mencari menu dan memilih kategori. */}
      <form className="mb-6 flex items-end gap-3">
        <div>
          <label htmlFor="q" className="mb-1 block text-xs font-semibold">Cari menu</label>
          <input id="q" name="q" defaultValue={q} placeholder="Ketik nama menu" className="h-10 w-72 rounded-lg border border-neutral-800 px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="kategori" className="mb-1 block text-xs font-semibold">Kategori</label>
          <select id="kategori" name="kategori" defaultValue={kategori} className="h-10 w-52 rounded-lg border border-neutral-800 bg-white px-3 text-sm">
            <option value="">Semua kategori</option>
            {daftarKategori.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="h-10 rounded-lg border border-neutral-800 px-5 text-sm font-semibold hover:bg-neutral-100">Cari</button>
      </form>

      {/* Tabel untuk menampilkan daftar menu. */}
      <table className="w-full border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-xs">
          <tr>
            <th className="px-3 py-3 text-left">Gambar</th>
            <th className="px-3 py-3 text-left">Nama Menu</th>
            <th className="px-3 py-3 text-left">Kategori</th>
            <th className="px-3 py-3 text-right">Harga Jual</th>
            <th className="px-3 py-3 text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {tampil.length === 0 && (
            <tr>
              <td colSpan={5} className="px-3 py-8 text-center text-neutral-600">Tidak ada menu yang cocok.</td>
            </tr>
          )}
          {tampil.map((m) => (
            <tr key={m.id} className="border-t border-neutral-300">
              <td className="px-3 py-2"><div className="h-10 w-10 bg-neutral-300" /></td>
              <td className="px-3 py-3 font-semibold">{m.nama}</td>
              <td className="px-3 py-3">{m.kategori ?? "-"}</td>
              <td className="px-3 py-3 text-right">{formatRupiah(m.harga)}</td>
              <td className="px-3 py-3">
                <span className={"inline-block border px-2 py-0.5 text-xs font-semibold " + GAYA_STATUS[m.status]}>
                  {LABEL_STATUS[m.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Informasi menu yang tidak bisa dipesan. */}
      <p className="mt-4 text-xs text-neutral-600">
        * Menu Habis, Nonaktif, atau tanpa resep tidak dapat dipesan.
      </p>
    </>
  );
}