"use server";

// tombol-tombol di halaman Menu milik Manajer.
//  1. simpanMenuAction      = tombol "Simpan" 
//  2. ubahStatusMenuAction  = tombol "Aktifkan" 
//  3. hapusMenuAction       = tombol "Hapus" 

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { validasiMenu, type ErrorMenu, type IsianMenu } from "@/lib/menu";
import { prisma } from "@/lib/prisma";

// Bentuk jawaban yang dikirim balik ke formulir kalau ada masalah.
type Jawaban = { message?: string; errors?: ErrorMenu; values?: IsianMenu } | undefined;

export async function simpanMenuAction(_prev: Jawaban, formData: FormData): Promise<Jawaban> {
  // 1. Satpam: hanya Manajer. (Tombol ini bisa dipanggil tanpa lewat halaman, jadi dijaga di sini juga.)
  await requireManajer();

  // 2. Kalau ada "id" berarti UBAH menu lama. Kalau tidak ada berarti TAMBAH menu baru.
  const idMentah = String(formData.get("id") ?? "");
  const id = idMentah === "" ? null : Number(idMentah);
  if (id !== null && !Number.isInteger(id)) return { message: "Menu tidak ditemukan" };

  const isian: IsianMenu = {
    nama: String(formData.get("nama") ?? ""),
    kategori: String(formData.get("kategori") ?? ""),
    deskripsi: String(formData.get("deskripsi") ?? ""),
    hargaJual: String(formData.get("hargaJual") ?? ""),
  };

  // 3. Periksa aturan (nama wajib, harga angka >= 0, dst).
  const hasil = validasiMenu(isian);
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  const data = {
    namaMenu: hasil.nama,
    kategori: hasil.kategori,
    deskripsi: hasil.deskripsi,
    hargaJual: hasil.hargaJual,
  };

  // 4. Simpan.
  //    Harga baru TIDAK mengubah pesanan lama, karena tiap pesanan sudah menyimpan "foto harga" saat dibuat.
  let idMenu: number;
  if (id === null) {
    // Menu baru langsung Aktif (isActive bawaan = true), tapi BELUM bisa dipesan sampai punya resep.
    const baru = await prisma.menu.create({ data, select: { id: true } });
    idMenu = baru.id;
  } else {
    const ada = await prisma.menu.findUnique({ where: { id }, select: { id: true } });
    if (!ada) return { message: "Menu tidak ditemukan" };
    await prisma.menu.update({ where: { id }, data });
    idMenu = id;
  }

  // 5. Selesai. Muat ulang daftar, lalu pindah halaman (redirect harus di luar try/catch).
  revalidatePath("/manajer/menu");
  // Menu baru -> langsung ke halaman Resep supaya bisa diisi bahannya. Menu lama -> kembali ke daftar.
  redirect(id === null ? `/manajer/resep/${idMenu}` : "/manajer/menu");
}

// Tombol Aktifkan / Nonaktifkan. Kalau sekarang Aktif -> jadi Nonaktif, dan sebaliknya.
// Aturan soal: menu nonaktif tidak bisa dipesan, tapi pesanan yang SUDAH ada tetap diproses.
// Jadi di sini kita cukup membalik satu tanda, pesanan lama tidak kita sentuh.
export async function ubahStatusMenuAction(formData: FormData): Promise<void> {
  await requireManajer();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  const menu = await prisma.menu.findUnique({ where: { id }, select: { isActive: true } });
  if (!menu) return;

  await prisma.menu.update({ where: { id }, data: { isActive: !menu.isActive } });
  revalidatePath("/manajer/menu");
}

// Tombol Hapus. Aturannya ketat supaya data lama tidak rusak:
//  - Menu yang SUDAH pernah ada di pesanan (aktif ataupun tidak) TIDAK boleh dihapus,
//    karena struk dan pesanan lama masih memakainya. Untuk menu seperti itu, pakai "Nonaktifkan".
//  - Menu yang belum pernah dipesan boleh dihapus. Resepnya ikut dihapus.
export async function hapusMenuAction(formData: FormData): Promise<void> {
  await requireManajer(); // satpam: hanya Manajer

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) redirect("/manajer/menu?galat=" + encodeURIComponent("Menu tidak ditemukan"));

  const menu = await prisma.menu.findUnique({
    where: { id },
    select: { namaMenu: true, _count: { select: { itemPesanan: true } } },
  });
  if (!menu) redirect("/manajer/menu?galat=" + encodeURIComponent("Menu tidak ditemukan"));

  // Sudah pernah dipesan? Tolak.
  if (menu._count.itemPesanan > 0) {
    redirect(
      "/manajer/menu?galat=" +
        encodeURIComponent(`Menu "${menu.namaMenu}" sudah pernah dipesan, jadi tidak dapat dihapus. Gunakan Nonaktifkan.`),
    );
  }

  // Hapus resep dulu, baru menunya (satu paket: kalau gagal, dua-duanya batal).
  try {
    await prisma.$transaction([prisma.recipe.deleteMany({ where: { menuId: id } }), prisma.menu.delete({ where: { id } })]);
  } catch (e) {
    // P2003 = database menolak karena menu ini baru saja dipakai pesanan (terjadi di detik yang sama).
    if ((e as { code?: string }).code === "P2003") {
      redirect("/manajer/menu?galat=" + encodeURIComponent(`Menu "${menu.namaMenu}" baru saja dipesan, jadi tidak dapat dihapus.`));
    }
    throw e;
  }

  revalidatePath("/manajer/menu");
  revalidatePath("/manajer/resep");
  redirect("/manajer/menu?info=" + encodeURIComponent(`Menu "${menu.namaMenu}" dihapus`));
}