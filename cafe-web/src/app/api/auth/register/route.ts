// POST /api/auth/register  -> Pelanggan mendaftar sendiri dari APK (butir 12).
// Body JSON: { "nomorTelepon": "081234567890", "password": "minimal8" }

import { z } from "zod";
import { jsonError } from "@/lib/api-auth";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validasiNomorHp, validasiPassword } from "@/lib/validation";

const Body = z.object({ nomorTelepon: z.string(), password: z.string() });

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "Body harus JSON berisi nomorTelepon dan password");
  }

  const errors: Record<string, string> = {};
  const hp = validasiNomorHp(parsed.data.nomorTelepon);
  const nomor = "value" in hp ? hp.value : null;
  if ("error" in hp) errors.nomorTelepon = hp.error;
  const passwordError = validasiPassword(parsed.data.password);
  if (passwordError) errors.password = passwordError;
  if (nomor === null || Object.keys(errors).length > 0) {
    return jsonError(422, "Data tidak valid", { errors });
  }

  const duplikat = { errors: { nomorTelepon: "Nomor HP sudah terdaftar" } };
  if (await prisma.user.findUnique({ where: { nomorTelepon: nomor }, select: { id: true } })) {
    return jsonError(409, "Nomor HP sudah terdaftar", duplikat);
  }

  try {
    const user = await prisma.user.create({
      data: { nomorTelepon: nomor, password: await hashPassword(parsed.data.password), role: "PELANGGAN" },
      select: { id: true, nomorTelepon: true, role: true },
    });
    return Response.json({ user }, { status: 201 });
  } catch (e) {
    // Dua permintaan bersamaan dengan nomor sama: UNIQUE di database yang menang.
    if ((e as { code?: string }).code === "P2002") {
      return jsonError(409, "Nomor HP sudah terdaftar", duplikat);
    }
    throw e;
  }
}
