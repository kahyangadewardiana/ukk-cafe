"use server";

// Berisi aksi untuk menyimpan menu dan mengubah status menu.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { validasiMenu, type ErrorMenu, type IsianMenu } from "@/lib/menu";
import { prisma } from "@/lib/prisma";

// Bentuk data yang dikembalikan ke formulir.
type Jawaban = { message?: string; errors?: ErrorMenu; values?: IsianMenu } | undefined;

// Menyimpan data menu baru atau memperbarui menu yang sudah ada.
export async function simpanMenuAction(_prev: Jawaban, formData: FormData): Promise<Jawaban> {
  // Pastikan hanya Manajer yang dapat menjalankan aksi ini.
  await requireManajer();

  // Periksa ID untuk menentukan apakah menu ditambah atau diubah.
  const idMentah = String(formData.get("id") ?? "");
  const id = idMentah === "" ? null : Number(idMentah);
  if (id !== null && !Number.isInteger(id)) return { message: "Menu tidak ditemukan" };

  // Ambil data dari formulir.
  const isian: IsianMenu = {
    nama: String(formData.get("nama") ?? ""),
    kategori: String(formData.get("kategori") ?? ""),
    deskripsi: String(formData.get("deskripsi") ?? ""),
    hargaJual: String(formData.get("hargaJual") ?? ""),
  };

  // Validasi data sebelum disimpan.
  const hasil = validasiMenu(isian);
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  const data = {
    namaMenu: hasil.nama,
    kategori: hasil.kategori,
    deskripsi: hasil.deskripsi,
    hargaJual: hasil.hargaJual,
  };

  // Simpan menu baru atau perbarui menu yang sudah ada.
  let idMenu: number;
  if (id === null) {
    // Menu baru langsung aktif, tetapi belum bisa dipesan tanpa resep.
    const baru = await prisma.menu.create({ data, select: { id: true } });
    idMenu = baru.id;
  } else {
    const ada = await prisma.menu.findUnique({ where: { id }, select: { id: true } });
    if (!ada) return { message: "Menu tidak ditemukan" };
    await prisma.menu.update({ where: { id }, data });
    idMenu = id;
  }

  // Perbarui daftar menu dan arahkan ke halaman berikutnya.
  revalidatePath("/manajer/menu");
  redirect(id === null ? `/manajer/resep/${idMenu}` : "/manajer/menu");
}

// Mengubah status menu antara aktif dan nonaktif.
export async function ubahStatusMenuAction(formData: FormData): Promise<void> {
  // Pastikan hanya Manajer yang dapat menjalankan aksi ini.
  await requireManajer();

  // Ambil dan periksa ID menu.
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  // Pastikan menu tersedia sebelum mengubah statusnya.
  const menu = await prisma.menu.findUnique({ where: { id }, select: { isActive: true } });
  if (!menu) return;

  // Balik status menu dan perbarui daftar.
  await prisma.menu.update({ where: { id }, data: { isActive: !menu.isActive } });
  revalidatePath("/manajer/menu");
}