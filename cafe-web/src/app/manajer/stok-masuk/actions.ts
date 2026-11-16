"use server";

// Menangani proses pencatatan stok masuk.
// Data pembelian disimpan dan stok bahan ditambahkan dalam satu transaksi.
// Jika salah satu proses gagal, semua perubahan dibatalkan.

import { revalidatePath } from "next/cache";
import { hariIniWib } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { validasiStokMasuk, type ErrorStokMasuk, type IsianStokMasuk } from "@/lib/stok-masuk";

export type JawabanStokMasuk =
  | {
      message?: string; // Pesan umum.
      sukses?: string; // Pesan berhasil.
      errors?: ErrorStokMasuk; // Pesan kesalahan setiap kolom.
      values?: IsianStokMasuk; // Menyimpan kembali isian jika terjadi kesalahan.
    }
  | undefined;

export async function catatStokMasukAction(_prev: JawabanStokMasuk, formData: FormData): Promise<JawabanStokMasuk> {
  // Memastikan hanya Manajer yang dapat mencatat stok masuk.
  const manajer = await requireManajer();

  // Mengambil data dari formulir.
  const isian: IsianStokMasuk = {
    bahanId: String(formData.get("bahanId") ?? ""),
    jumlah: String(formData.get("jumlah") ?? ""),
    tanggal: String(formData.get("tanggal") ?? ""),
  };

  // Memeriksa isian berdasarkan aturan stok masuk.
  // Tanggal dibandingkan dengan hari ini berdasarkan waktu Jakarta.
  const semuaBahan = await prisma.ingredient.findMany({ select: { id: true } });
  const hasil = validasiStokMasuk(isian, new Set(semuaBahan.map((b) => b.id)), hariIniWib());
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  // Menyimpan catatan pembelian sekaligus menambahkan stok bahan.
  // Keduanya dijalankan dalam satu transaksi database.
  // Increment digunakan untuk menambahkan jumlah ke stok yang sudah ada.
  // Tanggal disimpan berdasarkan waktu Jakarta (+07:00).
  const [, bahan] = await prisma.$transaction([
    prisma.stockEntry.create({
      data: {
        ingredientId: hasil.bahanId,
        managerId: manajer.id,
        jumlah: hasil.jumlah,
        tanggalMasuk: new Date(`${hasil.tanggal}T00:00:00+07:00`),
      },
    }),
    prisma.ingredient.update({
      where: { id: hasil.bahanId },
      data: { stok: { increment: hasil.jumlah } },
      select: { namaBahan: true, satuanDasar: true, stok: true },
    }),
  ]);

  // Memperbarui halaman yang menampilkan informasi stok.
  revalidatePath("/manajer/stok-masuk");
  revalidatePath("/manajer/bahan");
  revalidatePath("/manajer/menu");

  // Mengirim pesan berhasil beserta jumlah stok terbaru.
  return {
    sukses: `Stok ${bahan.namaBahan} bertambah ${hasil.jumlah} ${bahan.satuanDasar}. Stok sekarang: ${bahan.stok.toString()} ${bahan.satuanDasar}`,
  };
}