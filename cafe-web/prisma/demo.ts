import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { bacaCsv, konversiKeSatuanDasar, rapikanNama } from "../src/lib/impor";
import { prisma } from "../src/lib/prisma";

async function main() {
  const berkas = path.join(process.cwd(), "data", "Data_Seeder_CSV", "seed_stok_demo.csv");
  if (!existsSync(berkas)) throw new Error(`Berkas tidak ditemukan: ${berkas}`);

  for (const baris of bacaCsv(readFileSync(berkas, "utf8"))) {
    const nama = rapikanNama(baris.data.nama_bahan ?? "");
    const bahan = await prisma.ingredient.findFirst({ where: { namaBahan: nama } });
    if (!bahan) {
      throw new Error(`Bahan "${nama}" belum ada di database. Jalankan dulu: npm run db:impor`);
    }

    // 0.3 liter -> 300 ml (disesuaikan dengan satuan dasar bahan itu).
    const stokBaru = konversiKeSatuanDasar(baris.data.jumlah ?? "", baris.data.satuan ?? "", bahan.satuanDasar);
    if (stokBaru === null) {
      throw new Error(`Baris ${baris.nomor}: jumlah/satuan tidak valid atau tidak sejenis dengan satuan dasar ${bahan.satuanDasar}`);
    }

    await prisma.ingredient.update({ where: { id: bahan.id }, data: { stok: stokBaru } });
    console.log(
      `Stok ${bahan.namaBahan} ditetapkan ke ${baris.data.jumlah} ${baris.data.satuan} = ${Number(stokBaru)} ${bahan.satuanDasar}`,
    );
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());