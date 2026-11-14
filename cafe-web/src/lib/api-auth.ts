// Pengecekan login dan peran untuk REST API (dipakai APK Pelanggan).
// APK mengirim token lewat header:  Authorization: Bearer <token>

import { getUserFromToken, type AuthUser, type RoleName } from "@/lib/auth";

export function jsonError(status: number, message: string, extra?: Record<string, unknown>): Response {
  return Response.json({ message, ...extra }, { status });
}

type AuthResult = { user: AuthUser } | { response: Response };

// Cara pakai di route handler:
//   const auth = await authenticateApi(request, ["PELANGGAN"]);
//   if ("response" in auth) return auth.response;
//   const { user } = auth;
//
// Pelanggan yang masih memakai password sementara hanya boleh memanggil endpoint
// ganti password (allowMustChangePassword: true). Endpoint lain ditolak 403.
export async function authenticateApi(
  request: Request,
  roles: RoleName[],
  options: { allowMustChangePassword?: boolean } = {},
): Promise<AuthResult> {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : null;

  const user = await getUserFromToken(token);
  if (!user) return { response: jsonError(401, "Belum login atau sesi tidak valid") };
  if (!roles.includes(user.role)) return { response: jsonError(403, "Akses ditolak untuk peran ini") };
  if (user.wajibGantiPassword && !options.allowMustChangePassword) {
    return {
      response: jsonError(403, "Anda wajib mengganti password sementara terlebih dahulu", {
        code: "PASSWORD_CHANGE_REQUIRED",
      }),
    };
  }
  return { user };
}
