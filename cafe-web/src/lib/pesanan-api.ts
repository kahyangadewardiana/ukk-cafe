import type { IsianPesanan, StatusPesanan } from "./pesanan";

type Angka = string | number;
const adalahAngkaAtauTeks = (v: unknown): v is Angka => typeof v === "string" || typeof v === "number";

const keTeks = (v: Angka): string => String(v);

export type HasilBacaBody = {ok: true; isian: IsianPesanan} | {ok: false};

export function bacaBodyPesanan(json: unknown): HasilBacaBody {
    if (typeof json !== "object" || json === null ) return {ok: false};
    const b = json as Record<string, unknown>;
    if (!adalahAngkaAtauTeks(b.nomorMeja) || typeof b.metode !== "string" || !Array.isArray(b.items)) return {ok: false};

    const items: IsianPesanan["items"] = [];
    for (const it of b.items) {
        if (typeof it !== "object" || it === null) return {ok: false};
        const {menuId, jumlah} = it as Record<string, unknown>;
        if (!adalahAngkaAtauTeks(menuId) || !adalahAngkaAtauTeks(jumlah)) return {ok: false};
        items.push({menuId: keTeks(menuId), jumlah: keTeks(jumlah)});
    }
    return {ok: true, isian: {nomorMeja: keTeks(b.nomorMeja), metode: b.metode, items}};
}

export function statusHttpBuat(kode: "MENU_TIDAK_BISA" | "SUDAH_ADA_BARU" | "STOK_BERUBAH" | "STOK_KURANG"): number {
    return kode === "MENU_TIDAK_BISA" ? 422 : 409;
}

type Uang = {toFixed(n: number): string};
const uang = (v: Uang): string => v.toFixed(2);

export type PesananDb = {
    id: number;
    nomorPesanan: string;
    status: StatusPesanan;
    nomorMeja: number;
    metodePembayaran: "TUNAI" | "QRIS";
    subtotal: Uang;
    biayaLayanan: Uang;
    pajak: Uang;
    total: Uang;
    createdAt: Date;
    items?: {jumlah: number; hargaSatuan: Uang; subtotalItem: Uang; menu: {namaMenu: string}}[];
}

export function ringkasanPesanan(p: PesananDb) {
    return{
        id: p.id,
        nomorPesanan: p.nomorPesanan,
        status: p.status,
        nomorMeja: p.nomorMeja,
        metodePembayaran: p.metodePembayaran,
        total: uang(p.total),
        dibuatPada: p.createdAt.toISOString(),
    }
}

export function detailPesanan(p: PesananDb) {
    return {
        ...ringkasanPesanan(p),
        struk: {
            items: (p.items ?? []).map((i) => ({
                nama: i.menu.namaMenu,
                jumlah: i.jumlah,
                hargaSatuan: uang(i.hargaSatuan),
                subtotalItem: uang(i.subtotalItem),
            })),
            subtotal: uang(p.subtotal),
            biayaLayanan: uang(p.biayaLayanan),
            pajak: uang(p.pajak),
            total: uang(p.total),
        },
    };
}