import { authenticateApi } from "@/lib/api-auth";
import { ambilMenuUntukKasir } from "@/lib/menu-kasir";

export async function GET(request: Request) {
    const auth = await authenticateApi(request, ["PELANGGAN"]);
    if ("response" in auth) return auth.response;

    const menu = await ambilMenuUntukKasir();
    return Response.json({menu});
}