// Endpoint untuk pelanggan mengganti password melalui APK.
// Digunakan juga untuk mengganti password sementara setelah direset Kasir.

import { z } from "zod";
import { authenticateApi, jsonError } from "@/lib/api-auth";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validasiPassword } from "@/lib/validation";

// Menentukan format data password baru yang harus dikirim.
const Body = z.object({ passwordBaru: z.string() });

export async function POST(request: Request) {
  // Memeriksa token login dan memastikan akun memiliki role pelanggan.
  const auth = await authenticateApi(request, ["PELANGGAN"], { allowMustChangePassword: true });
  if ("response" in auth) return auth.response;

  // Memeriksa format data yang dikirim dari APK.
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "Body harus JSON berisi passwordBaru");
  }

  // Memastikan password baru memenuhi aturan yang ditentukan.
  const pesanSalah = validasiPassword(parsed.data.passwordBaru);
  if (pesanSalah) {
    return jsonError(422, "Data tidak valid", { errors: { passwordBaru: pesanSalah } });
  }

  // Menyimpan password baru dalam bentuk hash dan menghapus status wajib ganti password.
  await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      password: await hashPassword(parsed.data.passwordBaru),
      wajibGantiPassword: false,
    },
  });

  // Mengirim pesan jika password berhasil diganti.
  return Response.json({ message: "Password berhasil diganti" });
}