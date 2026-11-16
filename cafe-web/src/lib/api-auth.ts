// Mengatur pengecekan login dan hak akses untuk REST API APK Pelanggan.
// Token dikirim melalui header: Authorization: Bearer <token>

import { getUserFromToken, type AuthUser, type RoleName } from "@/lib/auth";

// Membuat response error dengan status dan pesan tertentu.
export function jsonError(status: number, message: string, extra?: Record<string, unknown>): Response {
  return Response.json({ message, ...extra }, { status });
}

type AuthResult = { user: AuthUser } | { response: Response };

// Memeriksa token, role, dan kewajiban mengganti password sebelum mengakses API.
export async function authenticateApi(
  request: Request,
  roles: RoleName[],
  options: { allowMustChangePassword?: boolean } = {},
): Promise<AuthResult> {
  // Mengambil token dari header Authorization.
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : null;

  // Memastikan token valid dan akun masih terdaftar.
  const user = await getUserFromToken(token);
  if (!user) return { response: jsonError(401, "Belum login atau sesi tidak valid") };

  // Memastikan role user sesuai dengan hak akses endpoint.
  if (!roles.includes(user.role)) return { response: jsonError(403, "Akses ditolak untuk peran ini") };

  // Menolak akses jika user masih wajib mengganti password sementara.
  if (user.wajibGantiPassword && !options.allowMustChangePassword) {
    return {
      response: jsonError(403, "Anda wajib mengganti password sementara terlebih dahulu", {
        code: "PASSWORD_CHANGE_REQUIRED",
      }),
    };
  }

  // Mengembalikan data user jika semua pemeriksaan berhasil.
  return { user };
}