"use server";

// FILE INI: tombol "Simpan Resep" (UC-15).
// Cara simpan: resep lama menu itu DIHAPUS semua, lalu diganti resep baru. Dua langkah ini dibungkus
// jadi satu "paket" (transaksi): kalau langkah ke-2 gagal, langkah ke-1 dibatalkan juga.
// Jadi tidak mungkin resep jadi setengah-setengah atau malah kosong.

import { revalidatePath } from "next/cache";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { validasiResep, type ErrorBaris } from "@/lib/resep";

// Satu baris di formulir: bahan apa, berapa takarannya.
export type BarisForm = { bahanId: string; jumlah: string };

export type JawabanResep =
  | {
      message?: string; // pesan umum (merah)
      sukses?: string; // pesan berhasil
      errorsBaris?: ErrorBaris[]; // pesan salah per baris
    }
  | undefined;

export async function simpanResepAction(_prev: JawabanResep, formData: FormData): Promise<JawabanResep> {
  // 1. Satpam: hanya Manajer.
  await requireManajer();

  // 2. Menu yang mana?
  const menuId = Number(formData.get("menuId"));
  if (!Number.isInteger(menuId)) return { message: "Menu tidak ditemukan" };
  const menu = await prisma.menu.findUnique({ where: { id: menuId }, select: { id: true } });
  if (!menu) return { message: "Menu tidak ditemukan" };

  // 3. Baca baris-baris resep. Formulir mengirim "bahanId" dan "jumlah" berulang-ulang, satu pasang per baris.
  const bahanIds = formData.getAll("bahanId").map(String);
  const jumlahs = formData.getAll("jumlah").map(String);
  const isian = bahanIds.map((b, i) => ({ bahanId: b, jumlah: jumlahs[i] ?? "" }));

  // 4. Periksa aturan. Butuh daftar nomor bahan yang benar-benar ada (supaya bahan palsu ditolak).
  const semuaBahan = await prisma.ingredient.findMany({ select: { id: true } });
  const hasil = validasiResep(isian, new Set(semuaBahan.map((b) => b.id)));
  if (!hasil.ok) return { message: hasil.message, errorsBaris: hasil.errorsBaris };

  // 5. Simpan: hapus resep lama, tulis resep baru (satu paket).
  await prisma.$transaction([
    prisma.recipe.deleteMany({ where: { menuId } }),
    prisma.recipe.createMany({
      data: hasil.baris.map((b) => ({ menuId, ingredientId: b.bahanId, jumlahBahan: b.jumlah })),
    }),
  ]);

  // 6. Muat ulang halaman yang menampilkan resep/HPP/status.
  revalidatePath("/manajer/menu");
  revalidatePath(`/manajer/resep/${menuId}`);
  return { sukses: "Resep tersimpan" };
}
