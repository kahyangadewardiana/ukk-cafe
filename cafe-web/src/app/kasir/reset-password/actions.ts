"use server";

// FILE INI: tombol "Reset Password" milik Kasir. Sesuai soal UC-05:
//  1. Kasir menekan Reset Password untuk seorang pelanggan.
//  2. Sistem memberi PASSWORD SEMENTARA.
//  3. Sistem menandai: pelanggan WAJIB ganti password saat login berikutnya.

import { requireRole, hashPassword } from "@/lib/auth";
import { buatPasswordSementara } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export async function resetPasswordAction(
  _prev: { error?: string; nomorTelepon?: string; passwordSementara?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string; nomorTelepon?: string; passwordSementara?: string } | undefined> {
  // Satpam di pintu tombol: HANYA Kasir yang boleh reset password.
  // (Manajer dan orang yang belum login ditolak di sini.)
  await requireRole("KASIR");

  // Ambil nomor id pelanggan yang tombolnya ditekan.
  const id = Number(formData.get("userId"));
  if (!Number.isInteger(id)) return { error: "Pelanggan tidak ditemukan" };

  // Cari pelanggannya. Syarat: orangnya harus berperan PELANGGAN.
  // (Jadi Kasir tidak bisa me-reset password sesama staf lewat cara ini.)
  const pelanggan = await prisma.user.findFirst({
    where: { id, role: "PELANGGAN" },
    select: { id: true, nomorTelepon: true },
  });
  if (!pelanggan) return { error: "Pelanggan tidak ditemukan" };

  // Buat password sementara yang baru, acak.
  const sementara = buatPasswordSementara();

  // Simpan password sementara itu (dalam bentuk diacak / hash),
  // dan pasang tanda wajibGantiPassword = true.
  await prisma.user.update({
    where: { id: pelanggan.id },
    data: {
      password: await hashPassword(sementara),
      wajibGantiPassword: true,
    },
  });

  // Kirim password sementara ke layar Kasir supaya bisa disampaikan ke pelanggan.
  // PENTING: password asli hanya ada di sini, SEKALI. Di database yang tersimpan cuma versi acaknya.
  return { nomorTelepon: pelanggan.nomorTelepon ?? "", passwordSementara: sementara };
}
