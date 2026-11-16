// Mengatur autentikasi, password, token JWT, sesi login, dan hak akses user.
// Semua pemeriksaan hak akses dilakukan di server.

import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

// Daftar role yang tersedia dalam aplikasi.
export type RoleName = "KASIR" | "MANAGER" | "PELANGGAN";

// Struktur data user yang digunakan untuk autentikasi.
export type AuthUser = {
  id: number;
  nama: string | null;
  username: string | null;
  nomorTelepon: string | null;
  role: RoleName;
  wajibGantiPassword: boolean;
};

export const SESSION_COOKIE = "kks_session";
const TOKEN_TTL = "7d";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

// Mengubah password menjadi hash sebelum disimpan ke database.
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// Memeriksa apakah password sesuai dengan hash yang tersimpan.
export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Mengambil secret key dari .env untuk proses JWT.
function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET belum diisi di .env (minimal 32 karakter)");
  }
  return new TextEncoder().encode(secret);
}

// Membuat token JWT berdasarkan ID dan role user.
export function signToken(userId: number, role: RoleName): Promise<string> {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(TOKEN_TTL)
    .sign(secretKey());
}

// Memeriksa keaslian token dan mengambil data ID serta role di dalamnya.
async function verifyToken(token: string): Promise<{ userId: number; role: RoleName } | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    const role = payload.role;
    if (!Number.isInteger(userId)) return null;
    if (role !== "KASIR" && role !== "MANAGER" && role !== "PELANGGAN") return null;
    return { userId, role };
  } catch {
    return null; // Mengembalikan null jika token tidak valid atau kedaluwarsa.
  }
}

// Mengambil data user dari database setelah token berhasil diverifikasi.
export async function getUserFromToken(token: string | null | undefined): Promise<AuthUser | null> {
  if (!token) return null;
  const verified = await verifyToken(token);
  if (!verified) return null;
  const user = await prisma.user.findUnique({
    where: { id: verified.userId },
    select: { id: true, nama: true, username: true, nomorTelepon: true, role: true, wajibGantiPassword: true },
  });
  if (!user || user.role !== verified.role) return null;
  return user;
}

// Membuat sesi login web dengan menyimpan token ke cookie.
export async function startSession(userId: number, role: RoleName): Promise<void> {
  const token = await signToken(userId, role);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

// Menghapus cookie untuk mengakhiri sesi login.
export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// Mengambil data user dari cookie sesi yang sedang aktif.
export async function getSessionUser(): Promise<AuthUser | null> {
  const store = await cookies();
  return getUserFromToken(store.get(SESSION_COOKIE)?.value);
}

// Menentukan halaman utama berdasarkan role user.
export function homePath(role: RoleName): string | null {
  if (role === "KASIR") return "/kasir/menu";
  if (role === "MANAGER") return "/manajer/bahan";
  return null;
}

// Memastikan user sudah login dan memiliki role yang sesuai sebelum membuka halaman.
export async function requireRole(...roles: RoleName[]): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect("/akses-ditolak");
  return user;
}