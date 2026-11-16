"use server";

// Action untuk memproses pergantian password Kasir dan Manajer.

import { redirect } from "next/navigation";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validasiPassword } from "@/lib/validation";

export async function gantiPasswordAction(
  _prev: { error?: string; sukses?: boolean } | undefined,
  formData: FormData,
): Promise<{ error?: string; sukses?: boolean } | undefined> {
  // Memeriksa sesi login dan memastikan user sudah login.
  const user = await getSessionUser();
  if (!user) redirect("/login");

  // Menolak pelanggan karena pergantian password dilakukan melalui APK.
  if (user.role === "PELANGGAN") {
    return { error: "Pelanggan mengganti password lewat aplikasi (APK)" };
  }

  // Mengambil password baru dan konfirmasi dari form.
  const passwordBaru = String(formData.get("passwordBaru") ?? "");
  const konfirmasi = String(formData.get("konfirmasi") ?? "");

  // Memvalidasi password sesuai aturan yang ditentukan.
  const pesanSalah = validasiPassword(passwordBaru);
  if (pesanSalah) return { error: pesanSalah };

  // Memastikan password baru dan konfirmasi memiliki isi yang sama.
  if (passwordBaru !== konfirmasi) {
    return { error: "Konfirmasi password tidak sama" };
  }

  // Menyimpan password baru dalam bentuk hash dan menghapus status wajib ganti password.
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: await hashPassword(passwordBaru),
      wajibGantiPassword: false,
    },
  });

  // Mengembalikan status berhasil jika password sudah diperbarui.
  return { sukses: true };
}