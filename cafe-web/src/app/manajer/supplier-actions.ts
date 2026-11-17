"use server"

import { revalidatePath } from "next/cache";
import { requireManajer } from "@/lib/guard";
import { pastikanHargaTerbaru } from "@/lib/supplier-service";

export async function perbaruiHargaAction(): Promise<void> {
    await requireManajer(); // Memastikan hanya Manajer yang bisa menjalankan fungsi ini.
    await pastikanHargaTerbaru(true); // Meminta pembaruan harga bahan dari Supplier.
    revalidatePath("/manajer", "layout") // Memperbarui tampilan halaman Manajer.
}
