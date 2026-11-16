// Halaman ini Hanya mengambil daftar menu

import { requireRole } from "@/lib/auth";
import { ambilMenuUntukKasir } from "@/lib/menu-kasir";
import BuatPesananForm from "./BuatPesananForm";

export default async function BuatPesananPage() {
    await requireRole("KASIR");

    const menus = await ambilMenuUntukKasir();
    return(
        <>
        <h1 className="mb-6 text-2xl font-bold">Buat Pesanan</h1>
        <BuatPesananForm menus ={menus}/>
        </>
    )
}