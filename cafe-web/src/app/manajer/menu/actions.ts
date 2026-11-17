"use server";

// Mengatur tombol pada halaman Menu milik Manajer.
// - simpanMenuAction: Menambah atau mengubah menu.
// - ubahStatusMenuAction: Mengaktifkan atau menonaktifkan menu.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireManajer } from "@/lib/guard";
import { validasiMenu, type ErrorMenu, type IsianMenu } from "@/lib/menu";
import { prisma } from "@/lib/prisma";

// Bentuk data yang dikirim kembali ke formulir jika terjadi kesalahan.
type Jawaban = { message?: string; errors?: ErrorMenu; values?: IsianMenu } | undefined;

export async function simpanMenuAction(_prev: Jawaban, formData: FormData): Promise<Jawaban> {
  // Pastikan hanya Manajer yang bisa menjalankan aksi ini.
  await requireManajer();

  // Jika ada ID, berarti mengubah menu. Jika tidak ada, berarti membuat menu baru.
  const idMentah = String(formData.get("id") ?? "");
  const id = idMentah === "" ? null : Number(idMentah);
  if (id !== null && !Number.isInteger(id)) return { message: "Menu tidak ditemukan" };

  // Ambil data yang dikirim dari formulir.
  const isian: IsianMenu = {
    nama: String(formData.get("nama") ?? ""),
    kategori: String(formData.get("kategori") ?? ""),
    deskripsi: String(formData.get("deskripsi") ?? ""),
    hargaJual: String(formData.get("hargaJual") ?? ""),
  };

  // Periksa apakah semua data sudah sesuai aturan.
  const hasil = validasiMenu(isian);
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  // Pastikan kategori sesuai dengan data kategori yang tersedia.
  // Gunakan penulisan resmi dari tabel master, misalnya "minuman" menjadi "Minuman".
  // Menu lama boleh tetap menggunakan kategori sebelumnya jika berasal dari hasil impor.
  let kategoriFinal = hasil.kategori;
  if (hasil.kategori !== null) {
    const resmi = await prisma.menuCategory.findUnique({ where: { nama: hasil.kategori }, select: { nama: true } });
    if (resmi) {
      kategoriFinal = resmi.nama;
    } else {
      const lama = id !== null ? await prisma.menu.findUnique({ where: { id }, select: { kategori: true } }) : null;
      if (lama?.kategori !== hasil.kategori) {
        return { errors: { kategori: "Kategori tidak dikenal. Pilih dari daftar." }, values: isian };
      }
    }
  }

  // Siapkan data menu yang akan disimpan.
  const data = {
    namaMenu: hasil.nama,
    kategori: kategoriFinal,
    deskripsi: hasil.deskripsi,
    hargaJual: hasil.hargaJual,
  };

  // Simpan data menu baru atau perbarui menu yang sudah ada.
  // Perubahan harga tidak memengaruhi pesanan lama karena harga pesanan sudah disimpan saat dibuat.
  let idMenu: number;
  if (id === null) {
    // Menu baru langsung Aktif, tetapi belum bisa dipesan jika belum memiliki resep.
    const baru = await prisma.menu.create({ data, select: { id: true } });
    idMenu = baru.id;
  } else {
    const ada = await prisma.menu.findUnique({ where: { id }, select: { id: true } });
    if (!ada) return { message: "Menu tidak ditemukan" };
    await prisma.menu.update({ where: { id }, data });
    idMenu = id;
  }

  // Perbarui halaman daftar menu setelah data berhasil disimpan.
  revalidatePath("/manajer/menu");
  // Menu baru diarahkan ke halaman resep. Menu yang diubah kembali ke daftar menu.
  redirect(id === null ? `/manajer/resep/${idMenu}` : "/manajer/menu");
}

// Mengubah status menu dari Aktif menjadi Nonaktif atau sebaliknya.
// Menu nonaktif tidak bisa dipesan, tetapi pesanan yang sudah ada tetap diproses.
// Perubahan ini hanya memengaruhi status menu, bukan pesanan lama.
export async function ubahStatusMenuAction(formData: FormData): Promise<void> {
  // Pastikan hanya Manajer yang bisa mengubah status menu.
  await requireManajer();

  // Ambil ID menu dari formulir dan periksa apakah berupa angka bulat.
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  // Cari menu berdasarkan ID.
  const menu = await prisma.menu.findUnique({ where: { id }, select: { isActive: true } });
  if (!menu) return;

  // Balik status menu dan perbarui halaman daftar menu.
  await prisma.menu.update({ where: { id }, data: { isActive: !menu.isActive } });
  revalidatePath("/manajer/menu");
}