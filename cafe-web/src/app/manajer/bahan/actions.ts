"use server";

// FILE INI: tombol "Simpan" di formulir bahan. Dipakai untuk TAMBAH bahan baru dan UBAH bahan lama.
// Sesuai soal UC-13: Manajer mengisi data -> sistem memeriksa -> sistem menyimpan.
// Sekalian UC-16: batas minimum stok adalah salah satu isian bahan.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validasiBahan } from "@/lib/bahan";
import { requireManajer } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

// Bentuk jawaban yang dikirim balik ke formulir kalau ada masalah.
type Jawaban =
  | {
      message?: string; // pesan umum, misalnya "Bahan tidak ditemukan"
      errors?: { nama?: string; satuanDasar?: string; stokMinimum?: string }; // pesan per kolom
      values?: { nama: string; satuanDasar: string; stokMinimum: string }; // isian tadi, supaya tidak hilang
    }
  | undefined;

export async function simpanBahanAction(_prev: Jawaban, formData: FormData): Promise<Jawaban> {
  // 1. Satpam di pintu tombol: hanya Manajer. (Pintu ini bisa dipanggil orang tanpa lewat halaman,
  //    jadi penjagaan di halaman SAJA tidak cukup.)
  await requireManajer();

  // 2. Baca isian formulir. Kalau ada "id", berarti sedang UBAH. Kalau tidak ada, berarti TAMBAH.
  const idMentah = String(formData.get("id") ?? "");
  const id = idMentah === "" ? null : Number(idMentah);
  if (id !== null && !Number.isInteger(id)) return { message: "Bahan tidak ditemukan" };

  const isian = {
    nama: String(formData.get("nama") ?? ""),
    satuanDasar: String(formData.get("satuanDasar") ?? ""),
    stokMinimum: String(formData.get("stokMinimum") ?? ""),
  };

  // 3. Periksa aturan dasar (nama tidak kosong, satuan g/ml/pcs, batas minimum angka).
  const hasil = validasiBahan(isian);
  if (!hasil.ok) return { errors: hasil.errors, values: isian };

  // 4. Periksa NAMA GANDA. Aturan soal: beda huruf besar/kecil atau spasi di awal/akhir = sama.
  //    Nama sudah dirapikan (spasi dibuang) di langkah 3. Pembandingan di database tidak peduli
  //    huruf besar/kecil. Jadi "susu uht" dan "Susu UHT" ketahuan sama.
  //    "NOT: { id }" artinya: jangan bandingkan dengan dirinya sendiri saat sedang mengubah.
  const kembar = await prisma.ingredient.findFirst({
    where: { namaBahan: hasil.nama, ...(id !== null ? { NOT: { id } } : {}) },
    select: { id: true },
  });
  const pesanKembar = "Nama bahan sudah terdaftar (huruf besar/kecil dan spasi di awal/akhir dianggap sama)";
  if (kembar) return { errors: { nama: pesanKembar }, values: isian };

  // 5. Kalau sedang UBAH: satuan dasar TIDAK boleh diganti kalau bahan sudah dipakai
  //    (sudah ada di resep atau sudah punya catatan stok masuk). Alasannya: kalau "g" tiba-tiba
  //    jadi "ml", semua takaran resep dan stok jadi salah arti.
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

  // 6. Simpan ke database.
  try {
    if (id === null) {
      // TAMBAH: stok awal 0. Stok hanya bertambah lewat "Stok Masuk" (soal: stok masuk dicatat Manajer).
      await prisma.ingredient.create({
        data: { namaBahan: hasil.nama, satuanDasar: hasil.satuanDasar, stokMinimum: hasil.stokMinimum },
      });
    } else {
      // UBAH: stok TIDAK disentuh di sini.
      await prisma.ingredient.update({
        where: { id },
        data: { namaBahan: hasil.nama, satuanDasar: hasil.satuanDasar, stokMinimum: hasil.stokMinimum },
      });
    }
  } catch (e) {
    // Kalau dua orang menyimpan nama yang sama di detik yang sama, database yang jadi wasit
    // (nama bahan di database punya aturan UNIK). Kodenya "P2002".
    if ((e as { code?: string }).code === "P2002") return { errors: { nama: pesanKembar }, values: isian };
    throw e;
  }

  // 7. Selesai. Suruh daftar bahan memuat ulang datanya, lalu kembali ke daftar.
  revalidatePath("/manajer/bahan");
  redirect("/manajer/bahan"); // redirect harus di luar try/catch
}
