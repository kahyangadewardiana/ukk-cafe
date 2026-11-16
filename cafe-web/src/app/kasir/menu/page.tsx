// halaman "Daftar Menu" milik Kasir. Alamatnya: /kasir/menu (wireframe W02)
// Kasir hanya melihat: gambar (kotak abu-abu), nama, kategori, harga jual, status.
// Kasir TIDAK melihat resep, HPP, dan margin.
import { requireRole } from "@/lib/auth";
import { ambilMenuUntukKasir } from "@/lib/menu-kasir";
import { formatRupiah } from "@/lib/format";
import { LABEL_STATUS, type StatusMenu } from "@/lib/menu-status";

const GAYA_STATUS: Record<StatusMenu, string> = {
  TERSEDIA: "border-black bg-white",
  HABIS: "border-black bg-neutral-300",
  NONAKTIF: "border-black bg-black text-white",
  BELUM_ADA_RESEP: "border-dashed border-black bg-black"
};

export default async function DaftarMenuKasirPage({searchParams,} : {
  // "q"  = kata Pencarian, "Kategori" = kategori yang dipilih. keduanya dari  alamatnya (q?=... dan kategori=...)
  searchParams: Promise<{ q?: string; kategori?: string}>
})  {
  await requireRole("KASIR"); 

  const {q = "", kategori = ""} = await searchParams;
  const semua = await ambilMenuUntukKasir();

  // Daftar kategori untuk kotak pilihan 
  const daftarKategori = [...new Set(semua.map((m) => m.kategori).filter((k): k is string => !!k))];

  // Menyaring Pencarian menurut pencarian dan kategori
  const cari = q.trim().toLocaleLowerCase();
  const tampil = semua.filter(
    (m) => (cari === "" || m.nama.toLocaleLowerCase().includes(cari)) && (kategori === "" || m.kategori === kategori),
  );

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Daftar Menu</h1>

      <form className="mb-6 flex items-end gap-3">
        <div>
          <label htmlFor="q" className="mb-1 block text-xs font-semibold">Cari Menu</label>
          <input id="q" name="q" defaultValue={q} placeholder="Ketik Nama Menu" className="h-10 w-72 rounded-lg border border-neutral-800 px-3 text-sm" />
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
    </>
  )
}