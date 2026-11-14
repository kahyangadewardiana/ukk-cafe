// POST /api/auth/login  -> Pelanggan login di APK dengan nomor HP + password.
// Body JSON: { "nomorTelepon": "081234567890", "password": "..." }
// Staf (Kasir/Manajer) login lewat halaman web /login, bukan endpoint ini.

import { z } from "zod";
import { jsonError } from "@/lib/api-auth";
import { signToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalisasiNomorHp } from "@/lib/validation";

const Body = z.object({ nomorTelepon: z.string(), password: z.string() });

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "Body harus JSON berisi nomorTelepon dan password");
  }

  const user = await prisma.user.findUnique({
    where: { nomorTelepon: normalisasiNomorHp(parsed.data.nomorTelepon) },
  });

  // Pesan sama untuk semua kegagalan agar nomor yang terdaftar tidak bisa ditebak.
  if (!user || user.role !== "PELANGGAN" || !(await verifyPassword(parsed.data.password, user.password))) {
    return jsonError(401, "Nomor HP atau password salah");
  }

  const token = await signToken(user.id, user.role);
  return Response.json({
    token,
    user: {
      id: user.id,
      nomorTelepon: user.nomorTelepon,
      nama: user.nama,
      role: user.role,
      // true bila password masih sementara hasil reset Kasir: APK harus
      // langsung membuka layar "Ganti Password Wajib".
      wajibGantiPassword: user.wajibGantiPassword,
    },
  });
}
