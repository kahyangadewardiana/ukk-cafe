"use server";

// Action untuk menambah dan mengubah data bahan oleh Manajer.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validasiBahan } from "@/lib/bahan";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

// Tipe data untuk mengirim pesan kesalahan dan mempertahankan isian formulir.
type Jawaban =
  | {
      message?: string;
      errors?: { nama?: string; satuanDasar?: string; stokMinimum?: string };
      values?: { nama: string; satuanDasar: string; stokMinimum: string };
    }
  | undefined;

export async function simpanBahanAction(_prev: Jawaban, formData: FormData): Promise<Jawaban> {
  // Memastikan hanya Manajer yang dapat menjalankan action ini.
  await requireManajer();

  // Mengambil data formulir dan menentukan apakah bahan akan ditambah atau diubah.
  const idMentah = String(formData.get("id") ?? "");
  const id = idMentah === "" ? null : Number(idMentah);
  if (id !== null && !Number.isInteger(id)) return { message: "Bahan tidak ditemukan" };

  const isian = {
    nama: String(formData.get("nama") ?? ""),
    satuanDasar: String(formData.get("satuanDasar") ?? ""),
    stokMinimum: String(formData.get("stokMinimum") ?? ""),
  };

  // Memvalidasi data bahan sebelum disimpan.
  const hasil = validasiBahan(isian);
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  // Memastikan nama bahan tidak sama dengan bahan lain.
  const kembar = await prisma.ingredient.findFirst({
    where: { namaBahan: hasil.nama, ...(id !== null ? { NOT: { id } } : {}) },
    select: { id: true },
  });
  const pesanKembar = "Nama bahan sudah terdaftar (huruf besar/kecil dan spasi di awal/akhir dianggap sama)";
  if (kembar) return { errors: { nama: pesanKembar }, values: isian };

  // Memastikan satuan dasar tidak berubah jika bahan sudah digunakan.
  if (id !== null) {
    const lama = await prisma.ingredient.findUnique({
      where: { id },
      select: { satuanDasar: true, _count: { select: { resep: true, stokMasuk: true } } },
    });
    if (!lama) return { message: "Bahan tidak ditemukan" };
    const sudahDipakai = lama._count.resep + lama._count.stokMasuk > 0;
    if (sudahDipakai && lama.satuanDasar !== hasil.satuanDasar) {
      return {
        errors: { satuanDasar: "Satuan dasar tidak dapat diubah karena bahan sudah dipakai di resep atau stok masuk" },
        values: isian,
      };
    }
  }

  // Menyimpan data bahan baru atau memperbarui bahan yang sudah ada.
  try {
    if (id === null) {
      // Menambahkan bahan baru tanpa mengubah stok awal.
      await prisma.ingredient.create({
        data: { namaBahan: hasil.nama, satuanDasar: hasil.satuanDasar, stokMinimum: hasil.stokMinimum },
      });
    } else {
      // Memperbarui informasi bahan tanpa mengubah stok.
      await prisma.ingredient.update({
        where: { id },
        data: { namaBahan: hasil.nama, satuanDasar: hasil.satuanDasar, stokMinimum: hasil.stokMinimum },
      });
    }
  } catch (e) {
    // Menangani jika nama bahan ternyata sudah digunakan saat proses penyimpanan.
    if ((e as { code?: string }).code === "P2002") return { errors: { nama: pesanKembar }, values: isian };
    throw e;
  }

  // Memperbarui daftar bahan dan kembali ke halaman daftar.
  revalidatePath("/manajer/bahan");
  redirect("/manajer/bahan");
}