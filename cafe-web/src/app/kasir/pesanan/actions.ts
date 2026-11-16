"use server";

// FILE INI: tombol-tombol Kasir untuk pesanan.
//  1. buatPesananKasirAction  = tombol "Buat Pesanan" (UC-07, UC-08)
//  2. ubahStatusAction        = tombol "Proses" dan "Selesaikan" (UC-09)
//  3. batalkanAction          = tombol "Batalkan" (UC-10)
// Semuanya hanya boleh dipakai KASIR. Manajer dan Pelanggan ditolak (soal: Manajer tidak membuat
// pesanan dan tidak mengubah statusnya).

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { validasiIsianPesanan, type ErrorPesanan } from "@/lib/pesanan";
import { batalkanPesanan, buatPesanan, ubahStatusPesanan, type BahanKurang } from "@/lib/pesanan-service";

export type JawabanBuat =
  | {
      message?: string; // pesan umum (merah)
      errors?: ErrorPesanan; // pesan per kolom
      kekurangan?: BahanKurang[]; // bahan yang kurang (kalau stok tidak cukup)
    }
  | undefined;

export async function buatPesananKasirAction(_prev: JawabanBuat, formData: FormData): Promise<JawabanBuat> {
  // 1. Satpam: hanya Kasir.
  const kasir = await requireRole("KASIR");

  // 2. Baca isian. Formulir mengirim "menuId" dan "jumlah" berulang, satu pasang per menu yang dipilih.
  const menuIds = formData.getAll("menuId").map(String);
  const jumlahs = formData.getAll("jumlah").map(String);
  const hasil = validasiIsianPesanan({
    nomorMeja: String(formData.get("nomorMeja") ?? ""),
    metode: String(formData.get("metode") ?? ""),
    items: menuIds.map((m, i) => ({ menuId: m, jumlah: jumlahs[i] ?? "" })),
  });
  if (!hasil.ok) return { errors: hasil.errors };

  // 3. Buat pesanan (cek menu, cek stok gabungan, kurangi stok, simpan).
  const buat = await buatPesanan({
    createdById: kasir.id,
    customerId: null, // pesanan dari Kasir tidak punya pelanggan
    nomorMeja: hasil.nomorMeja,
    metode: hasil.metode,
    items: hasil.items,
  });
  if (!buat.ok) {
    return buat.kode === "STOK_KURANG"
      ? { message: buat.pesan, kekurangan: buat.kekurangan }
      : { message: buat.pesan };
  }

  // 4. Berhasil: muat ulang halaman yang menampilkan stok/pesanan, lalu ke Daftar Pesanan.
  revalidatePath("/kasir/pesanan");
  revalidatePath("/kasir/menu");
  revalidatePath("/manajer/bahan");
  revalidatePath("/manajer/menu");
  redirect(`/kasir/pesanan?info=${encodeURIComponent(`Pesanan ${buat.nomorPesanan} berhasil dibuat`)}`);
}

// Alamat tujuan setelah tombol ditekan: kembali ke tab yang sama, bawa pesan.
function kembaliKe(tab: string, kunci: "info" | "galat", pesan: string): never {
  const q = new URLSearchParams();
  if (["BARU", "DIPROSES", "SELESAI", "DIBATALKAN"].includes(tab)) q.set("status", tab);
  q.set(kunci, pesan);
  redirect(`/kasir/pesanan?${q.toString()}`);
}

export async function ubahStatusAction(formData: FormData): Promise<void> {
  await requireRole("KASIR");

  const id = Number(formData.get("id"));
  const ke = String(formData.get("ke"));
  const tab = String(formData.get("tab") ?? "");
  if (!Number.isInteger(id) || (ke !== "DIPROSES" && ke !== "SELESAI")) kembaliKe(tab, "galat", "Permintaan tidak valid");

  const hasil = await ubahStatusPesanan(id, ke as "DIPROSES" | "SELESAI");
  revalidatePath("/kasir/pesanan");
  if (!hasil.ok) kembaliKe(tab, "galat", hasil.pesan);
  kembaliKe(tab, "info", ke === "DIPROSES" ? "Pesanan diproses" : "Pesanan selesai");
}

export async function batalkanAction(formData: FormData): Promise<void> {
  await requireRole("KASIR");

  const id = Number(formData.get("id"));
  const tab = String(formData.get("tab") ?? "");
  if (!Number.isInteger(id)) kembaliKe(tab, "galat", "Permintaan tidak valid");

  const hasil = await batalkanPesanan(id);
  revalidatePath("/kasir/pesanan");
  revalidatePath("/kasir/menu");
  revalidatePath("/manajer/bahan");
  revalidatePath("/manajer/menu");
  if (!hasil.ok) kembaliKe(tab, "galat", hasil.pesan);
  kembaliKe(tab, "info", "Pesanan dibatalkan dan stok dikembalikan");
}
