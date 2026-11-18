import { authenticateApi, jsonError } from "@/lib/api-auth";
import { validasiIsianPesanan } from "@/lib/pesanan";
import {bacaBodyPesanan, ringkasanPesanan, statusHttpBuat} from "@/lib/pesanan-api";
import { buatPesanan } from "@/lib/pesanan-service";
import {prisma} from "@/lib/prisma";

export async function POST(request: Request) {
    const auth = await authenticateApi(request, ["PELANGGAN"]);
    if ("response" in auth) return auth.response;

    const baca = bacaBodyPesanan(await request.json().catch(() => null));
    if (!baca.ok) return jsonError(400, "Body harus JSON berisi nomorMeja, metode, dan items [{menuId, jumlah}]");

    const isian = validasiIsianPesanan(baca.isian);
    if (!isian.ok) return jsonError(422, "Data tidak valid", {error: isian.errors});

    const hasil = await buatPesanan({
        createdById: auth.user.id,
        customerId: auth.user.id,
        nomorMeja: isian.nomorMeja,
        metode: isian.metode,
        items: isian.items,
    });

    if (!hasil.ok) {
        const status = statusHttpBuat(hasil.kode);
        return hasil.kode === "STOK_KURANG"
        ? jsonError(status, hasil.pesan, {kode: hasil.kode, kekurangan: hasil.kekurangan})
        : jsonError(status, hasil.pesan, {kode: hasil.kode});
    }

    return Response.json({id: hasil.orderId, nomorPesanan: hasil.nomorPesanan}, {status: 201});
}

export async function GET(request: Request) {
    const auth = await authenticateApi(request, ["PELANGGAN"]);

    if ("response" in auth) return auth.response;

    const daftar = await prisma.order.findMany({
        where: {customerId: auth.user.id},
        orderBy: {id: "desc"},
    });
    return Response.json({pesanan: daftar.map(ringkasanPesanan)});
}