"use server";

// Menangani proses penyimpanan resep menu.
// Resep lama dihapus dan diganti dengan resep baru dalam satu transaksi.
// Jika penyimpanan gagal, perubahan akan dibatalkan.

import { revalidatePath } from "next/cache";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { validasiResep, type ErrorBaris } from "@/lib/resep";

// Data bahan dan takaran dari formulir.
export type BarisForm = { bahanId: string; jumlah: string };

// Hasil proses penyimpanan resep.
export type JawabanResep =
  | {
      message?: string; // pesan kesalahan
      sukses?: string; // pesan berhasil
      errorsBaris?: ErrorBaris[]; // kesalahan pada setiap baris
    }
  | undefined;

export async function simpanResepAction(_prev: JawabanResep, formData: FormData): Promise<JawabanResep> {
  // Pastikan hanya Manajer yang dapat menyimpan resep.
  await requireManajer();

  // Ambil dan periksa ID menu.
  const menuId = Number(formData.get("menuId"));
  if (!Number.isInteger(menuId)) return { message: "Menu tidak ditemukan" };
  const menu = await prisma.menu.findUnique({ where: { id: menuId }, select: { id: true } });
  if (!menu) return { message: "Menu tidak ditemukan" };

  // Ambil data bahan dan takaran dari formulir.
  const bahanIds = formData.getAll("bahanId").map(String);
  const jumlahs = formData.getAll("jumlah").map(String);
  const isian = bahanIds.map((b, i) => ({ bahanId: b, jumlah: jumlahs[i] ?? "" }));

  // Validasi resep dan pastikan semua bahan tersedia di database.
  const semuaBahan = await prisma.ingredient.findMany({ select: { id: true } });
  const hasil = validasiResep(isian, new Set(semuaBahan.map((b) => b.id)));
  if (!hasil.ok) return { message: hasil.message, errorsBaris: hasil.errorsBaris };

  // Ganti resep lama dengan resep baru dalam satu transaksi.
  await prisma.$transaction([
    prisma.recipe.deleteMany({ where: { menuId } }),
    prisma.recipe.createMany({
      data: hasil.baris.map((b) => ({ menuId, ingredientId: b.bahanId, jumlahBahan: b.jumlah })),
    }),
  ]);

  // Perbarui halaman yang menampilkan resep, HPP, dan status menu.
  revalidatePath("/manajer/menu");
  revalidatePath(`/manajer/resep/${menuId}`);
  return { sukses: "Resep tersimpan" };
}