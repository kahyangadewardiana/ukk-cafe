"use server";

// Mengatur semua tindakan Kasir pada pesanan.
// 1. Membuat pesanan.
// 2. Mengubah status pesanan.
// 3. Membatalkan pesanan.
// Semua tindakan hanya boleh dilakukan oleh Kasir.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { validasiIsianPesanan, type ErrorPesanan } from "@/lib/pesanan";
import { batalkanPesanan, buatPesanan, ubahStatusPesanan, type BahanKurang } from "@/lib/pesanan-service";

// Menentukan bentuk hasil dari proses pembuatan pesanan.
export type JawabanBuat =
  | {
      message?: string; // Pesan kesalahan umum.
      errors?: ErrorPesanan; // Kesalahan pada setiap kolom.
      kekurangan?: BahanKurang[]; // Daftar bahan yang stoknya kurang.
    }
  | undefined;

export async function buatPesananKasirAction(_prev: JawabanBuat, formData: FormData): Promise<JawabanBuat> {
  // Memastikan hanya Kasir yang dapat membuat pesanan.
  const kasir = await requireRole("KASIR");

  // Mengambil data menu dan jumlah yang dikirim dari formulir.
  const menuIds = formData.getAll("menuId").map(String);
  const jumlahs = formData.getAll("jumlah").map(String);

  // Memeriksa apakah semua isian pesanan sudah benar.
  const hasil = validasiIsianPesanan({
    nomorMeja: String(formData.get("nomorMeja") ?? ""),
    metode: String(formData.get("metode") ?? ""),
    items: menuIds.map((m, i) => ({ menuId: m, jumlah: jumlahs[i] ?? "" })),
  });
  if (!hasil.ok) return { errors: hasil.errors };

  // Membuat pesanan dan memeriksa ketersediaan stok bahan.
  const buat = await buatPesanan({
    createdById: kasir.id,
    customerId: null, // Pesanan dari Kasir tidak terhubung dengan pelanggan.
    nomorMeja: hasil.nomorMeja,
    metode: hasil.metode,
    items: hasil.items,
  });
  if (!buat.ok) {
    return buat.kode === "STOK_KURANG"
      ? { message: buat.pesan, kekurangan: buat.kekurangan }
      : { message: buat.pesan };
  }

  // Memperbarui halaman yang menampilkan data terkait pesanan.
  revalidatePath("/kasir/pesanan");
  revalidatePath("/kasir/menu");
  revalidatePath("/manajer/bahan");
  revalidatePath("/manajer/menu");

  // Mengarahkan Kasir ke halaman daftar pesanan dengan pesan berhasil.
  redirect(`/kasir/pesanan?info=${encodeURIComponent(`Pesanan ${buat.nomorPesanan} berhasil dibuat`)}`);
}

// Mengarahkan kembali ke tab pesanan yang sama sambil membawa pesan.
function kembaliKe(tab: string, kunci: "info" | "galat", pesan: string): never {
  const q = new URLSearchParams();
  if (["BARU", "DIPROSES", "SELESAI", "DIBATALKAN"].includes(tab)) q.set("status", tab);
  q.set(kunci, pesan);
  redirect(`/kasir/pesanan?${q.toString()}`);
}

export async function ubahStatusAction(formData: FormData): Promise<void> {
  // Memastikan hanya Kasir yang dapat mengubah status pesanan.
  await requireRole("KASIR");

  // Mengambil ID pesanan, status tujuan, dan tab yang sedang dibuka.
  const id = Number(formData.get("id"));
  const ke = String(formData.get("ke"));
  const tab = String(formData.get("tab") ?? "");

  // Memeriksa apakah ID dan status tujuan valid.
  if (!Number.isInteger(id) || (ke !== "DIPROSES" && ke !== "SELESAI")) kembaliKe(tab, "galat", "Permintaan tidak valid");

  // Mengubah status pesanan sesuai pilihan.
  const hasil = await ubahStatusPesanan(id, ke as "DIPROSES" | "SELESAI");
  revalidatePath("/kasir/pesanan");

  // Menampilkan pesan jika proses gagal atau berhasil.
  if (!hasil.ok) kembaliKe(tab, "galat", hasil.pesan);
  kembaliKe(tab, "info", ke === "DIPROSES" ? "Pesanan diproses" : "Pesanan selesai");
}

export async function batalkanAction(formData: FormData): Promise<void> {
  // Memastikan hanya Kasir yang dapat membatalkan pesanan.
  await requireRole("KASIR");

  // Mengambil ID pesanan dan tab yang sedang dibuka.
  const id = Number(formData.get("id"));
  const tab = String(formData.get("tab") ?? "");

  // Memeriksa apakah ID pesanan valid.
  if (!Number.isInteger(id)) kembaliKe(tab, "galat", "Permintaan tidak valid");

  // Membatalkan pesanan dan mengembalikan stok bahan.
  const hasil = await batalkanPesanan(id);

  // Memperbarui halaman yang menampilkan data pesanan dan stok.
  revalidatePath("/kasir/pesanan");
  revalidatePath("/kasir/menu");
  revalidatePath("/manajer/bahan");
  revalidatePath("/manajer/menu");

  // Menampilkan pesan jika pembatalan gagal atau berhasil.
  if (!hasil.ok) kembaliKe(tab, "galat", hasil.pesan);
  kembaliKe(tab, "info", "Pesanan dibatalkan dan stok dikembalikan");
}