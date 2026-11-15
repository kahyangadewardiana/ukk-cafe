"use server";

// FILE INI: tombol "Catat Stok Masuk" (UC-17).
// Manajer mengisi: bahan apa, berapa banyak, tanggal pembelian.
// Sistem menyimpan catatannya DAN menambah stok bahan itu. Dua langkah ini satu paket (transaksi):
// kalau salah satu gagal, dua-duanya batal. Jadi stok tidak mungkin bertambah tanpa catatan, atau sebaliknya.

import { revalidatePath } from "next/cache";
import { hariIniWib } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { validasiStokMasuk, type ErrorStokMasuk, type IsianStokMasuk } from "@/lib/stok-masuk";

export type JawabanStokMasuk =
  | {
      message?: string; // pesan umum
      sukses?: string; // pesan berhasil
      errors?: ErrorStokMasuk; // pesan salah per kolom
      values?: IsianStokMasuk; // isian tadi (supaya tidak hilang kalau salah)
    }
  | undefined;

export async function catatStokMasukAction(_prev: JawabanStokMasuk, formData: FormData): Promise<JawabanStokMasuk> {
  // 1. Satpam: hanya Manajer. Dia juga yang tercatat sebagai pencatat (managerId).
  const manajer = await requireManajer();

  // 2. Baca isian.
  const isian: IsianStokMasuk = {
    bahanId: String(formData.get("bahanId") ?? ""),
    jumlah: String(formData.get("jumlah") ?? ""),
    tanggal: String(formData.get("tanggal") ?? ""),
  };

  // 3. Periksa aturan. "hariIni" memakai jam Jakarta supaya tanggal masa depan ditolak dengan benar.
  const semuaBahan = await prisma.ingredient.findMany({ select: { id: true } });
  const hasil = validasiStokMasuk(isian, new Set(semuaBahan.map((b) => b.id)), hariIniWib());
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  // 4. Simpan catatan + tambah stok (satu paket).
  //    "increment" artinya "tambah sekian ke angka yang ada di database". Ini aman kalau dua orang
  //    mencatat bersamaan, karena yang menambah adalah database, bukan kita menghitung sendiri.
  //    Tanggal disimpan sebagai tengah malam jam Jakarta (+07:00).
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

  // 5. Muat ulang halaman yang menampilkan stok.
  revalidatePath("/manajer/stok-masuk");
  revalidatePath("/manajer/bahan");
  revalidatePath("/manajer/menu");

  return {
    sukses: `Stok ${bahan.namaBahan} bertambah ${hasil.jumlah} ${bahan.satuanDasar}. Stok sekarang: ${bahan.stok.toString()} ${bahan.satuanDasar}`,
  };
}
