"use server";

// FILE INI: tombol "Simpan Password" di halaman Ganti Password (Kasir dan Manajer).
// Sesuai soal UC-03: Kasir/Manajer mengisi password baru, sistem mengeceknya, lalu menyimpannya.

import { redirect } from "next/navigation";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validasiPassword } from "@/lib/validation";

export async function gantiPasswordAction(
  _prev: { error?: string; sukses?: boolean } | undefined,
  formData: FormData,
): Promise<{ error?: string; sukses?: boolean } | undefined> {
  // 1. Cek dulu: siapa yang menekan tombol ini?
  //    (Tombol di web itu "pintu terbuka". Orang jahat bisa memanggilnya tanpa lewat halaman.
  //     Jadi pintunya HARUS dijaga di sini, bukan hanya di halaman.)
  const user = await getSessionUser();
  if (!user) redirect("/login"); // belum login -> suruh login dulu

  // 2. Pelanggan tidak memakai web. Pelanggan ganti password lewat aplikasi (APK).
  if (user.role === "PELANGGAN") {
    return { error: "Pelanggan mengganti password lewat aplikasi (APK)" };
  }

  // 3. Ambil isi kolom yang diketik orang.
  const passwordBaru = String(formData.get("passwordBaru") ?? "");
  const konfirmasi = String(formData.get("konfirmasi") ?? "");

  // 4. Cek aturan: minimal 8 karakter. Kalau kurang, tolak.
  const pesanSalah = validasiPassword(passwordBaru);
  if (pesanSalah) return { error: pesanSalah };

  // 5. Cek: dua kolom harus sama persis (supaya tidak salah ketik).
  if (passwordBaru !== konfirmasi) {
    return { error: "Konfirmasi password tidak sama" };
  }

  // 6. Simpan. Password TIDAK disimpan apa adanya. Password "diacak" dulu (hash)
  //    supaya kalau database bocor, passwordnya tetap tidak bisa dibaca.
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: await hashPassword(passwordBaru),
      wajibGantiPassword: false, // sudah ganti, jadi tidak wajib ganti lagi
    },
  });

  return { sukses: true };
}
