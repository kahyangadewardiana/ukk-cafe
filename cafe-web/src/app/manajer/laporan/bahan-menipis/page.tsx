import { formatAngka } from "@/lib/format";
import { requireManajer } from "@/lib/guard";
import {prisma} from "@/lib/prisma";
import { tr } from "zod/locales";

export default async function LaporanBahanMenipisPage() {
    await requireManajer();

    const semua = await prisma.ingredient.findMany({orderBy: {namaBahan: "asc"}});

    const menipis = semua.filter((b) => b.stok.lte(b.stokMinimum));

    return(
        <>
        <table className="w-full border border-neutral-800 text-sm">
            <thead className="bg-neutral-200 text-xs">
                <tr>
                    <th className="px-3 py-3 text-left">Bahan</th>
                    <th className="px-3 py-3 text-center">Satuan</th>
                    <th className="px-3 py-3 text-right">Stok</th>
                    <th className="px-3 py-3 text-right">Batas Minimum</th>
                    <th className="px-3 py-3 text-left">Status</th>
                </tr>
            </thead>
            <tbody>
                {menipis.length === 0 && (
                    <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-neutral-600">Tidak ada bahan yang menipis</td>
                    </tr>
                )}
                {menipis.map((b) => (
                    <tr key={b.id} className="border-t border-neutral-300">
                        <td className="px-3 py-3 font-semibold">{b.namaBahan}</td>
                        <td className="px-3 py-3 text-center">{b.satuanDasar}</td>
                        <td className="px-3 py-3 text-right">{formatAngka(b.stok)}</td>
                        <td className="px-3 py-3 text-right">{formatAngka(b.stokMinimum)}</td>
                        <td className="px-3 py-3">
                            <span className="inline-block border border-black bg-black px-2 py-0.5 text-xs font-semibold text-white">Menipis</span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>

        <p className="mt-4 text-xs text-neutral-600">
            *Daftar otomatis: stok sama dengan atau kurang dari batas minimum. Batas minimum diatur di menu bahan.
        </p>
        </>
    )
}