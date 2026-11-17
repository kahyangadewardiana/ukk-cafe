import { formatTanggal } from "@/lib/format";
import {prisma} from "@/lib/prisma";
import { perbaruiHargaAction } from "@/app/manajer/supplier-actions";
import type { HasilSinkron } from "@/lib/supplier-service";

export default async function BannerSupplier({hasil}: {hasil: HasilSinkron}) {
    const terbaru = await  prisma.ingredient.aggregate({_max: {tanggalUpdateHarga: true}});
    const tanggal = terbaru._max.tanggalUpdateHarga;
    const teksTanggal = tanggal ? `diperbarui ${formatTanggal(tanggal)}` : "belum ada harga yag tersimpan";

    return (
        <div role={hasil.ok ? "status" : "alert"}
            className={"mb-4 flex items-center justify-between gap-4 px-3 py-2 text-sm " + (hasil.ok ? "border border-neutral-300 bg-neutral-100" : "border-2 border-black")}>
                <p className={hasil.ok ? "" : "font-semibold"}>
                    {hasil.ok ? `Harga bahan dari supplier (${teksTanggal}).` : `Supplier tidak dapat dihubungi (${hasil.pesan}).`}
                </p>
                <form action={perbaruiHargaAction}>
                    <button type="submit" className="h-8 shrink-0 rounded-lg border border-neutral-800 bg-white px-3 text-xs font-semibold hover:bg-neutral-100">
                        Perbarui Harga
                    </button>
                </form>
        </div>
    )
}