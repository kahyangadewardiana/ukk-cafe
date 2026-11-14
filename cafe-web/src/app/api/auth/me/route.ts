// GET /api/auth/me  -> data akun Pelanggan yang sedang login (untuk menguji token).
// Header: Authorization: Bearer <token>

import { authenticateApi } from "@/lib/api-auth";

export async function GET(request: Request) {
  // allowMustChangePassword: layar ganti password wajib perlu tahu statusnya.
  const auth = await authenticateApi(request, ["PELANGGAN"], { allowMustChangePassword: true });
  if ("response" in auth) return auth.response;
  return Response.json({ user: auth.user });
}
