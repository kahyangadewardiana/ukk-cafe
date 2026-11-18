import { authenticateApi, jsonError } from "@/lib/api-auth";
import {detailPesanan} from "@/lib/pesanan-api";
import {prisma} from "@/lib/prisma";

export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
    const auth = await authenticateApi(request, ["PELANGGAN"]);
    if ("response" in auth) return auth.response;

    const {id: idMentah} = await params;
    const id = /^\d+$/.test(idMentah) ? Number(idMentah) : NaN;
    if (!Number.isSafeInteger(id)) return jsonError(404, "Pesanan tidak ditemukan");

    const p = await prisma.order.findFirst({
        where: {id, customerId: auth.user.id},
        include: {items: {include: {menu: {select: {namaMenu: true}}}, orderBy: {id: "asc"}}},
    });

    if (!p) return jsonError(404, "Pesanan tidak ditemukan");
    return Response.json({pesanan: detailPesanan});
}