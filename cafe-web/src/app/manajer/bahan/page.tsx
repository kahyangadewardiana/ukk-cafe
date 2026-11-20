// FILE INI: halaman "Kelola Bahan" milik Manajer. Alamatnya: /manajer/bahan
// Menampilkan semua bahan dalam satu tabel (sesuai wireframe W09).
// Berkas ini MENGGANTIKAN halaman Kelola Bahan yang lama (ditambah tombol pintasan "Stok Masuk").

import Link from "next/link";
import { formatAngka, formatRupiah, formatTanggal } from "@/lib/format";
import BannerSupplier from "@/components/BannerSupplier";
import { requireManajer } from "@/lib/guard";
import { cocokKata } from "@/lib/cari";
import { pastikanHargaTerbaru } from "@/lib/supplier-service";
import { prisma } from "@/lib/prisma";

export default async function KelolaBahanPage({
  searchParams,
}: {
  // "q" = kata pencarian, "status" = Menipis / Aman. Keduanya dari alamat (?q=...&status=...).
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireManajer(); // satpam: hanya Manajer
  const { q = "", status = "" } = await searchParams;

  // Tanya Supplier dulu supaya harga bahan (dan HPP/Margin) paling baru. Kalau gagal, harga lama tetap dipakai.
  const sinkron = await pastikanHargaTerbaru();

  // Ambil semua bahan, diurutkan dari A ke Z.
  const daftar = await prisma.ingredient.findMany({ orderBy: { namaBahan: "asc" } });

  // Saring menurut kata pencarian (nama bahan) dan status. Menipis = stok sama dengan ATAU kurang dari batas minimum.
  const tampil = daftar.filter((b) => {
    const menipis = b.stok.lte(b.stokMinimum);
    if (status === "MENIPIS" && !menipis) return false;
    if (status === "AMAN" && menipis) return false;
    return cocokKata(b.namaBahan, q);
  });

  return (
    <>
      <BannerSupplier hasil={sinkron} />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kelola Bahan</h1>
        <Link
          href="/manajer/bahan/baru"
          className="flex h-10 items-center rounded-lg bg-black px-5 text-sm font-semibold text-white"
        >
          + Tambah Bahan
        </Link>
      </div>

      {/* Formulir pencarian biasa (GET): saat "Cari" ditekan, alamat berubah jadi ?q=...&status=... */}
      <form className="mb-4 flex items-end gap-3">
        <div>
          <label htmlFor="q" className="mb-1 block text-xs font-semibold">Cari bahan</label>
          <input id="q" name="q" defaultValue={q} placeholder="Ketik nama bahan" className="h-10 w-72 rounded-lg border border-neutral-800 px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="status" className="mb-1 block text-xs font-semibold">Status</label>
          <select id="status" name="status" defaultValue={status} className="h-10 w-40 rounded-lg border border-neutral-800 bg-white px-3 text-sm">
            <option value="">Semua</option>
            <option value="MENIPIS">Menipis</option>
            <option value="AMAN">Aman</option>
          </select>
        </div>
        <button type="submit" className="h-10 rounded-lg border border-neutral-800 px-5 text-sm font-semibold hover:bg-neutral-100">Cari</button>
        {(q || status) && (
          <Link href="/manajer/bahan" className="flex h-10 items-center px-2 text-sm underline">Hapus pencarian</Link>
        )}
      </form>

      <table className="w-full border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-xs">
          <tr>
            <th className="px-3 py-3 text-left">Nama Bahan</th>
            <th className="px-3 py-3 text-center">Satuan</th>
            <th className="px-3 py-3 text-right">Stok</th>
            <th className="px-3 py-3 text-right">Batas Min.</th>
            <th className="px-3 py-3 text-right">Harga/Satuan</th>
            <th className="px-3 py-3 text-left">Update Harga</th>
            <th className="px-3 py-3 text-left">Status</th>
            <th className="px-3 py-3 text-left">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {tampil.length === 0 && (
            <tr>
              <td colSpan={8} className="px-3 py-8 text-center text-neutral-600">
                {daftar.length === 0
                  ? 'Belum ada bahan. Klik "+ Tambah Bahan" untuk mulai.'
                  : "Tidak ada bahan yang cocok."}
              </td>
            </tr>
          )}

          {tampil.map((b) => {
            // Aturan soal: bahan MENIPIS = stok sama dengan ATAU kurang dari batas minimum.
            // ".lte" artinya "less than or equal" (kurang dari atau sama dengan).
            const menipis = b.stok.lte(b.stokMinimum);

            return (
              <tr key={b.id} className="border-t border-neutral-300">
                <td className="px-3 py-3 font-semibold">{b.namaBahan}</td>
                <td className="px-3 py-3 text-center">{b.satuanDasar}</td>
                <td className="px-3 py-3 text-right">{formatAngka(b.stok)}</td>
                <td className="px-3 py-3 text-right">{formatAngka(b.stokMinimum)}</td>
                {/* Harga bahan nanti datang dari Supplier. Sebelum ada tanggal pembaruan, tampil "-". */}
                <td className="px-3 py-3 text-right">
                  {b.tanggalUpdateHarga ? formatRupiah(b.hargaPerSatuanDasar, 4) : "-"}
                </td>
                <td className="px-3 py-3">{b.tanggalUpdateHarga ? formatTanggal(b.tanggalUpdateHarga) : "-"}</td>
                <td className="px-3 py-3">
                  <span
                    className={
                      "inline-block border border-black px-2 py-0.5 text-xs font-semibold " +
                      (menipis ? "bg-black text-white" : "bg-white")
                    }
                  >
                    {menipis ? "Menipis" : "Aman"}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex gap-2">
                    <Link
                      href={`/manajer/bahan/${b.id}`}
                      className="inline-block rounded-lg border border-neutral-800 px-3 py-1 text-xs font-semibold hover:bg-neutral-100"
                    >
                      Ubah
                    </Link>
                    {/* Pintasan: buka halaman Stok Masuk dengan bahan ini sudah terpilih. */}
                    <Link
                      href={`/manajer/stok-masuk?bahan=${b.id}`}
                      className="inline-block rounded-lg border border-neutral-800 px-3 py-1 text-xs font-semibold hover:bg-neutral-100"
                    >
                      Stok Masuk
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-4 text-xs text-neutral-600">
        Menampilkan {tampil.length} dari {daftar.length} bahan.
        <br />* Menipis = stok sama dengan atau kurang dari batas minimum. Stok bertambah lewat menu Stok Masuk.
      </p>
    </>
  );
}