// Halaman Kelola Resep untuk menu tertentu.
// Kolom kiri menampilkan daftar menu, kolom kanan menampilkan formulir resep.

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import ResepForm from "./ResepForm";

export default async function ResepMenuPage({ params }: { params: Promise<{ menuId: string }> }) {
  // Pastikan hanya Manajer yang dapat mengakses halaman ini.
  await requireManajer();

  // Ambil dan periksa ID menu dari URL.
  const { menuId: idMentah } = await params;
  const menuId = Number(idMentah);
  if (!Number.isInteger(menuId)) notFound();

  // Ambil daftar menu, detail menu beserta resep, dan semua bahan.
  const [semuaMenu, menu, semuaBahan] = await Promise.all([
    prisma.menu.findMany({ orderBy: { namaMenu: "asc" }, select: { id: true, namaMenu: true } }),
    prisma.menu.findUnique({ where: { id: menuId }, include: { resep: { orderBy: { id: "asc" } } } }),
    prisma.ingredient.findMany({ orderBy: { namaBahan: "asc" } }),
  ]);
  if (!menu) notFound();

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Kelola Resep</h1>
      <div className="flex items-start gap-6">
        {/* Daftar menu untuk dipilih. */}
        <aside className="w-64 shrink-0 rounded-xl border border-neutral-800 p-3">
          <p className="mb-2 px-2 text-sm font-bold">Pilih Menu</p>
          <nav className="flex flex-col gap-1">
            {semuaMenu.map((m) => (
              <Link
                key={m.id}
                href={`/manajer/resep/${m.id}`}
                className={"rounded-lg px-3 py-2 text-sm " + (m.id === menuId ? "bg-neutral-200 font-bold" : "hover:bg-neutral-100")}
              >
                {m.namaMenu}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Formulir resep untuk menu yang dipilih.
            key={menu.id} membuat formulir baru saat menu berganti. */}
        <section className="flex-1">
          <ResepForm
            key={menu.id}
            menuId={menu.id}
            namaMenu={menu.namaMenu}
            hargaJual={menu.hargaJual.toString()}
            // Ubah data Decimal menjadi string agar bisa dikirim ke komponen browser.
            bahan={semuaBahan.map((b) => ({
              id: b.id,
              nama: b.namaBahan,
              satuan: b.satuanDasar,
              harga: b.tanggalUpdateHarga ? b.hargaPerSatuanDasar.toString() : null, // null berarti belum memiliki harga
            }))}
            awal={menu.resep.map((r) => ({ bahanId: String(r.ingredientId), jumlah: r.jumlahBahan.toString() }))}
          />
        </section>
      </div>
    </>
  );
}