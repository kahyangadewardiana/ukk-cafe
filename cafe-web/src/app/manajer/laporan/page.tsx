import { redirect } from "next/navigation";
import { requireManajer } from "@/lib/guard";

export default async function LaporanIndexPage() {
    await requireManajer();
    redirect("/manajer/laporan/penjualan")
}