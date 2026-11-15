// FILE INI: halaman resep satu menu. Alamatnya: /manajer/resep/5 (angka 5 = nomor menu).
// Kiri: daftar menu untuk dipilih. Kanan: formulir resep menu yang dipilih (sesuai wireframe W12).

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import ResepForm from "./ResepForm";

export default async function ResepMenuPage({ params }: { params: Promise<{ menuId: string }> }) {
  await requireManajer(); // satpam: hanya Manajer

  const { menuId: idMentah } = await params;
  const menuId = Number(idMentah);
  if (!Number.isInteger(menuId)) notFound();

  // Ambil: daftar semua menu (kolom kiri), menu yang dipilih + resepnya, dan semua bahan (untuk kotak pilihan).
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
        {/* KOLOM KIRI: pilih menu */}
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
