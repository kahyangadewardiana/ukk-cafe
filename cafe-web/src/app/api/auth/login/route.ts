// Endpoint login pelanggan melalui APK menggunakan nomor HP dan password.
// Login staf dilakukan melalui halaman web /login.

import { z } from "zod";
import { jsonError } from "@/lib/api-auth";
import { signToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalisasiNomorHp } from "@/lib/validation";

const Body = z.object({ nomorTelepon: z.string(), password: z.string() });

export async function POST(request: Request) {
  // Memeriksa apakah data login sesuai format yang dibutuhkan.
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "Body harus JSON berisi nomorTelepon dan password");
  }

  // Mencari akun berdasarkan nomor HP yang sudah dinormalisasi.
  const user = await prisma.user.findUnique({
    where: { nomorTelepon: normalisasiNomorHp(parsed.data.nomorTelepon) },
  });

  // Memeriksa akun, role pelanggan, dan kecocokan password.
  // Pesan error dibuat sama agar nomor terdaftar tidak bisa ditebak.
  if (!user || user.role !== "PELANGGAN" || !(await verifyPassword(parsed.data.password, user.password))) {
    return jsonError(401, "Nomor HP atau password salah");
  }

  // Membuat token login dan mengembalikan data akun pelanggan.
  const token = await signToken(user.id, user.role);
  return Response.json({
    token,
    user: {
      id: user.id,
      nomorTelepon: user.nomorTelepon,
      nama: user.nama,
      role: user.role,
      // Memberi tahu APK jika pelanggan wajib mengganti password.
      wajibGantiPassword: user.wajibGantiPassword,
    },
  });
}