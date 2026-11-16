"use server";

// Action untuk mereset password pelanggan oleh Kasir.

import { requireRole, hashPassword } from "@/lib/auth";
import { buatPasswordSementara } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export async function resetPasswordAction(
  _prev: { error?: string; nomorTelepon?: string; passwordSementara?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string; nomorTelepon?: string; passwordSementara?: string } | undefined> {
  // Memastikan hanya Kasir yang dapat melakukan reset password.
  await requireRole("KASIR");

  // Mengambil ID pelanggan dari form.
  const id = Number(formData.get("userId"));
  if (!Number.isInteger(id)) return { error: "Pelanggan tidak ditemukan" };

  // Memastikan pelanggan ditemukan dan memiliki role PELANGGAN.
  const pelanggan = await prisma.user.findFirst({
    where: { id, role: "PELANGGAN" },
    select: { id: true, nomorTelepon: true },
  });
  if (!pelanggan) return { error: "Pelanggan tidak ditemukan" };

  // Membuat password sementara untuk pelanggan.
  const sementara = buatPasswordSementara();

  // Menyimpan hash password dan menandai pelanggan wajib mengganti password.
  await prisma.user.update({
    where: { id: pelanggan.id },
    data: {
      password: await hashPassword(sementara),
      wajibGantiPassword: true,
    },
  });

  // Mengembalikan nomor telepon dan password sementara kepada Kasir.
  return { nomorTelepon: pelanggan.nomorTelepon ?? "", passwordSementara: sementara };
}