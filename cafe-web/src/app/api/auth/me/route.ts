// Endpoint untuk mengambil data akun pelanggan yang sedang login.
// Header: Authorization: Bearer <token>

import { authenticateApi } from "@/lib/api-auth";

export async function GET(request: Request) {
  // Memeriksa token dan memastikan akun memiliki role pelanggan.
  const auth = await authenticateApi(request, ["PELANGGAN"], { allowMustChangePassword: true });
  if ("response" in auth) return auth.response;

  // Mengembalikan data akun pelanggan yang berhasil diverifikasi.
  return Response.json({ user: auth.user });
}