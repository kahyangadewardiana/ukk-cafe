"use server";

import { redirect } from "next/navigation";
import { endSession, homePath, startSession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function loginAction(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string } | undefined> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Username dan password wajib diisi" };
  }

  const user = await prisma.user.findUnique({ where: { username } });

  // Web hanya untuk Kasir dan Manajer. Pelanggan (tanpa username) memakai APK.
  // Pesan sama untuk semua kegagalan agar akun yang ada tidak bisa ditebak.
  if (
    !user ||
    (user.role !== "KASIR" && user.role !== "MANAGER") ||
    !(await verifyPassword(password, user.password))
  ) {
    return { error: "Username atau password salah" };
  }

  await startSession(user.id, user.role);
  redirect(homePath(user.role) ?? "/login"); // redirect() melempar, jadi harus di luar try/catch
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}
