// FILE INI: halaman resep satu menu. Alamatnya: /manajer/resep/5 (angka 5 = nomor menu).
// Kiri: daftar menu untuk dipilih. Kanan: formulir resep menu yang dipilih (sesuai wireframe W12).

import Link from "next/link";
import { notFound } from "next/navigation";
import BannerSupplier from "@/components/BannerSupplier";
import { cocokKata } from "@/lib/cari";
import { requireManajer } from "@/lib/guard";
import { pastikanHargaTerbaru } from "@/lib/supplier-service";
import { prisma } from "@/lib/prisma";
import ResepForm from "./ResepForm";

export default async function ResepMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ menuId: string }>;
  // "q" = kata pencarian untuk daftar menu di kolom kiri (alamat: /manajer/resep/5?q=latte).
  searchParams: Promise<{ q?: string }>;
}) {
  await requireManajer(); // satpam: hanya Manajer

  // Tanya Supplier dulu supaya harga bahan (dan HPP/Margin) paling baru. Kalau gagal, harga lama tetap dipakai.
  const sinkron = await pastikanHargaTerbaru();

  const { menuId: idMentah } = await params;
  const { q = "" } = await searchParams;
  const kata = q.trim();
  const menuId = Number(idMentah);
  if (!Number.isInteger(menuId)) notFound();

  // Ambil: daftar semua menu (kolom kiri), menu yang dipilih + resepnya, dan semua bahan (untuk kotak pilihan).
  const [semuaMenu, menu, semuaBahan] = await Promise.all([
    prisma.menu.findMany({ orderBy: { namaMenu: "asc" }, select: { id: true, namaMenu: true } }),
    prisma.menu.findUnique({ where: { id: menuId }, include: { resep: { orderBy: { id: "asc" } } } }),
    prisma.ingredient.findMany({ orderBy: { namaBahan: "asc" } }),
  ]);
  if (!menu) notFound();

  // Daftar menu di kolom kiri disaring menurut kata pencarian. Menu yang sedang dibuka tetap terlihat di kolom kanan.
  const menuTampil = semuaMenu.filter((m) => cocokKata(m.namaMenu, kata));
  // Kata pencarian ikut dibawa saat pindah menu, supaya daftar tidak kembali penuh.
  const ikutiCari = kata ? `?q=${encodeURIComponent(kata)}` : "";

  return (
    <>
      <BannerSupplier hasil={sinkron} />
      <h1 className="mb-6 text-2xl font-bold">Kelola Resep</h1>
      <div className="flex items-start gap-6">
        {/* KOLOM KIRI: pilih menu */}
        <aside className="w-64 shrink-0 rounded-xl border border-neutral-800 p-3">
          <p className="mb-2 px-2 text-sm font-bold">Pilih Menu</p>
          {/* Formulir pencarian biasa (GET) ke halaman ini sendiri: alamat jadi /manajer/resep/5?q=... */}
          <form className="mb-2 flex gap-2 px-1">
            <input
              name="q"
              defaultValue={q}
              placeholder="Cari menu"
              aria-label="Cari menu"
              className="h-9 min-w-0 flex-1 rounded-lg border border-neutral-800 px-2 text-sm"
            />
            <button type="submit" className="h-9 shrink-0 rounded-lg border border-neutral-800 px-3 text-xs font-semibold hover:bg-neutral-100">
              Cari
            </button>
          </form>
          {kata && (
            <p className="mb-2 px-2 text-xs text-neutral-600">
              {menuTampil.length} dari {semuaMenu.length} menu.{" "}
              <Link href={`/manajer/resep/${menuId}`} className="underline">Hapus pencarian</Link>
            </p>
          )}
          <nav className="flex flex-col gap-1">
            {menuTampil.length === 0 && <p className="px-3 py-2 text-sm text-neutral-600">Tidak ada menu yang cocok.</p>}
            {menuTampil.map((m) => (
              <Link
                key={m.id}
                href={`/manajer/resep/${m.id}${ikutiCari}`}
                className={"rounded-lg px-3 py-2 text-sm " + (m.id === menuId ? "bg-neutral-200 font-bold" : "hover:bg-neutral-100")}
              >
                {m.namaMenu}
              </Link>
            ))}
          </nav>
        </aside>

        {/* KOLOM KANAN: formulir resep.
            key={menu.id} artinya: ganti menu -> formulir dibuat BARU (isian lama tidak ikut terbawa). */}
        <section className="flex-1">
          <ResepForm
            key={menu.id}
            menuId={menu.id}
            namaMenu={menu.namaMenu}
            hargaJual={menu.hargaJual.toString()}
            // Decimal tidak boleh dikirim ke komponen browser, jadi semuanya diubah jadi tulisan dulu.
            bahan={semuaBahan.map((b) => ({
              id: b.id,
              nama: b.namaBahan,
              satuan: b.satuanDasar,
              harga: b.tanggalUpdateHarga ? b.hargaPerSatuanDasar.toString() : null, // null = belum punya harga
            }))}
            awal={menu.resep.map((r) => ({ bahanId: String(r.ingredientId), jumlah: r.jumlahBahan.toString() }))}
          />
        </section>
      </div>
    </>
  );
}