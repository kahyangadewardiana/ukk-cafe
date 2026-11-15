// FILE INI: "satpam" khusus untuk halaman dan tombol milik MANAJER.
// Dipakai di semua halaman Manajer (Bahan, Menu, Resep, Stok Masuk, Laporan).
//
// Cara kerjanya: ada tiga peran di sistem ini: Kasir, Manajer, Pelanggan.
// Satpam ini bilang: "Kalau kamu Kasir atau Pelanggan, kamu BUKAN Manajer, jadi tidak boleh masuk."
// Yang tersisa hanya Manajer. Dengan cara ini kita tidak perlu menulis nama peran Manajer
// (supaya tidak salah ketik MANAJER atau MANAGER).

import { redirect } from "next/navigation";
import { getSessionUser, type AuthUser } from "@/lib/auth";

export async function requireManajer(): Promise<AuthUser> {
  // 1. Siapa yang datang? Kalau belum login, suruh login dulu.
  const user = await getSessionUser();
  if (!user) redirect("/login");

  // 2. Kasir dan Pelanggan tidak boleh masuk. Antar ke halaman "Akses ditolak".
  if (user.role === "KASIR" || user.role === "PELANGGAN") redirect("/akses-ditolak");

  // 3. Lolos: berarti dia Manajer.
  return user;
}