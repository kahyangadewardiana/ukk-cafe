import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { bacaCsv, rapikanNama } from "@/lib/impor";
import {prisma} from "../src/lib/prisma";

async function main() {
    const berkas = path.join(process.cwd(), "data", "Data_Seeder_CSV", "master_kategori_menu.csv");
    if (!existsSync(berkas)) throw new Error(`Berkas tidak ditemukan: ${berkas}`);

    for (const baris of bacaCsv(readFileSync(berkas, "utf8"))) {
        const kode = rapikanNama(baris.data.kode_kategori ?? "");
        const nama = rapikanNama(baris.data.nama_kategori ?? "");
        if (kode === "" || nama === "") {
            console.log(`Baris ${baris.nomor} dilewati (kode atau nama kosong)`);
            continue;
        } 

        await prisma.menuCategory.upsert({where: {nama}, update: {}, create: {kode, nama}});
        console.log(`Kategori menu: ${nama} (${kode})`);
    }
}  

main()
.catch((e) => {
    console.error(e);
    process.exit(1);
})
.finally(() => prisma.$disconnect());