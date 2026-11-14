// FILE INI: pintu API untuk Pelanggan mengganti password dari APK.
// Alamatnya: POST /api/auth/ganti-password
// Kiriman (JSON):  { "passwordBaru": "minimal8karakter" }
// Wajib bawa tiket login di header:  Authorization: Bearer <token>
//
// Pintu ini juga dipakai untuk "Ganti Password Wajib" (setelah Kasir reset password).

import { z } from "zod";
import { authenticateApi, jsonError } from "@/lib/api-auth";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validasiPassword } from "@/lib/validation";

// Bentuk kiriman yang kita mau: ada tulisan bernama passwordBaru.
const Body = z.object({ passwordBaru: z.string() });

export async function POST(request: Request) {
  // 1. Periksa tiket login. Pintu ini hanya untuk PELANGGAN.
  //    allowMustChangePassword: true artinya "pelanggan yang MASIH pakai password sementara
  //    boleh masuk lewat pintu ini". Ini satu-satunya pintu yang boleh mereka lewati.
  //    Pintu lain akan menolak mereka sampai password diganti.
  const auth = await authenticateApi(request, ["PELANGGAN"], { allowMustChangePassword: true });
  if ("response" in auth) return auth.response; // tiket salah/tidak ada -> berhenti di sini

  // 2. Baca kiriman. Kalau bentuknya salah, tolak.
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "Body harus JSON berisi passwordBaru");
  }

  // 3. Cek aturan soal: password minimal 8 karakter.
  const pesanSalah = validasiPassword(parsed.data.passwordBaru);
  if (pesanSalah) {
    return jsonError(422, "Data tidak valid", { errors: { passwordBaru: pesanSalah } });
  }

  // 4. Simpan password baru (diacak dulu), lalu cabut tanda "wajib ganti password".
  await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      password: await hashPassword(parsed.data.passwordBaru),
      wajibGantiPassword: false,
    },
  });

  return Response.json({ message: "Password berhasil diganti" });
}