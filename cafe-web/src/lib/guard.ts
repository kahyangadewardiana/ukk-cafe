// Memeriksa hak akses pengguna khusus halaman Manajer.

import { redirect } from "next/navigation";
import { getSessionUser, type AuthUser } from "@/lib/auth";

export async function requireManajer(): Promise<AuthUser> {
  // Periksa apakah pengguna sudah login.
  const user = await getSessionUser();
  if (!user) redirect("/login");

  // Tolak akses untuk Kasir dan Pelanggan.
  if (user.role === "KASIR" || user.role === "PELANGGAN") redirect("/akses-ditolak");

  // Izinkan akses untuk Manajer.
  return user;
}