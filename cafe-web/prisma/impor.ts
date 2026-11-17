import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { bacaCsv, kunciNama, prosesBahan, prosesMenu, prosesResep, type Ditolak } from "../src/lib/impor";
import { prisma } from "../src/lib/prisma";

const folder = path.join(process.cwd(), process.argv[2] ?? path.join("data", "Data_Awal"));

function baca(nama: string) {
  const berkas = path.join(folder, nama);
  if (!existsSync(berkas)) throw new Error(`Berkas tidak ditemukan: ${berkas}`);
  return bacaCsv(readFileSync(berkas, "utf8"));
}

const laporan: string[] = [];
const cetak = (teks = "") => {
  console.log(teks);
  laporan.push(teks);
};
const cetakDitolak = (judul: string, daftar: Ditolak[]) => {
  if (daftar.length === 0) return;
  cetak(`  ${judul} yang DILEWATI:`);
  for (const d of daftar) cetak(`    baris ${d.baris}: ${d.alasan}  [${d.isi}]`);
};

async function main() {
  // 1. Baca dan periksa semua berkas DULU (belum menyentuh database).
  const bahan = prosesBahan(baca("bahan.csv"));
  const menu = prosesMenu(baca("menu.csv"));
  const resep = prosesResep(baca("resep.csv"), new Set(menu.siap.map((m) => m.kode)), bahan.siap);

  // 2. Simpan ke database dalam satu paket.
  const sekarang = new Date(); // tanggal pembaruan harga = saat impor
  const hasil = await prisma.$transaction(
    async (tx) => {
      // ---------- BAHAN ----------
      const idBahan = new Map<string, number>(); // kunci nama -> nomor bahan
      let bahanBaru = 0;
      const bahanSudahAda: string[] = [];
      for (const b of bahan.siap) {
        // Perbandingan nama di database tidak peduli huruf besar/kecil.
        const ada = await tx.ingredient.findFirst({ where: { namaBahan: b.nama }, select: { id: true } });
        if (ada) {
          idBahan.set(kunciNama(b.nama), ada.id);
          bahanSudahAda.push(b.nama);
          continue;
        }
        const baru = await tx.ingredient.create({
          data: {
            namaBahan: b.nama,
            satuanDasar: b.satuanDasar,
            stok: b.stok,
            stokMinimum: "0", // aturan soal: batas minimum awal 0
            hargaPerSatuanDasar: b.harga,
            tanggalUpdateHarga: sekarang,
          },
          select: { id: true },
        });
        idBahan.set(kunciNama(b.nama), baru.id);
        bahanBaru++;
      }

      const idMenu = new Map<string, number>(); // kode menu -> nomor menu
      const menuBaruKode = new Set<string>(); // kode menu yang dibuat pada impor ini
      const menuSudahAda: string[] = [];
      for (const m of menu.siap) {
        const ada = await tx.menu.findFirst({ where: { namaMenu: m.nama }, select: { id: true } });
        if (ada) {
          idMenu.set(m.kode, ada.id);
          menuSudahAda.push(m.nama);
          continue;
        }
        const baru = await tx.menu.create({
          data: { namaMenu: m.nama, kategori: m.kategori, hargaJual: m.hargaJual, isActive: true },
          select: { id: true },
        });
        idMenu.set(m.kode, baru.id);
        menuBaruKode.add(m.kode);
      }

      let resepBaru = 0;
      let resepDilewatiMenuLama = 0;
      const data: { menuId: number; ingredientId: number; jumlahBahan: string }[] = [];
      for (const r of resep.siap) {
        if (!menuBaruKode.has(r.kodeMenu)) {
          resepDilewatiMenuLama++;
          continue;
        }
        const menuId = idMenu.get(r.kodeMenu);
        const ingredientId = idBahan.get(kunciNama(r.namaBahan));
        if (menuId === undefined || ingredientId === undefined) continue;
        data.push({ menuId, ingredientId, jumlahBahan: r.jumlah });
      }
      if (data.length > 0) {
        const dibuat = await tx.recipe.createMany({ data, skipDuplicates: true });
        resepBaru = dibuat.count;
      }
      const master = new Set((await tx.menuCategory.findMany({ select: { nama: true } })).map((k) => kunciNama(k.nama)));
      const kategoriAsing = [...new Set(menu.siap.map((m) => m.kategori).filter((k): k is string => k !== null && !master.has(kunciNama(k))))];

      return { bahanBaru, bahanSudahAda, menuBaru: menuBaruKode.size, menuSudahAda, resepBaru, resepDilewatiMenuLama, master: master.size, kategoriAsing };
    },
    { timeout: 120_000, maxWait: 10_000 },
  );

  cetak("=== LAPORAN IMPOR DATA AWAL ===");
  cetak(`Waktu: ${sekarang.toISOString()}`);
  cetak(`Folder: ${folder}`);
  cetak();
  cetak(`BAHAN  : ${hasil.bahanBaru} dibuat, ${hasil.bahanSudahAda.length} sudah ada (dilewati), ${bahan.ditolak.length} baris ditolak`);
  cetakDitolak("Baris bahan", bahan.ditolak);
  cetak(`MENU   : ${hasil.menuBaru} dibuat, ${hasil.menuSudahAda.length} sudah ada (dilewati), ${menu.ditolak.length} baris ditolak`);
  cetakDitolak("Baris menu", menu.ditolak);
  cetak(
    `RESEP  : ${hasil.resepBaru} baris dibuat, ${hasil.resepDilewatiMenuLama} dilewati (menunya sudah ada sebelumnya), ${resep.ditolak.length} baris ditolak`,
  );
  if (resep.dicocokkan.length > 0) {
    cetak("  Nama bahan salah ketik yang DICOCOKKAN:");
    for (const c of resep.dicocokkan) cetak(`    baris ${c.baris}: "${c.dari}" -> "${c.ke}"`);
  }
  cetakDitolak("Baris resep", resep.ditolak);
  if (hasil.master === 0) cetak("\nPERINGATAN: tabel kategori menu kosong. Jalankan npm run db:master.");
  else if (hasil.kategoriAsing.length > 0) cetak(`\nPERINGATAN: kategori di luar master: ${hasil.kategoriAsing.join(", ")}`);
  cetak("\nCatatan: satuan kg dan liter sudah diubah ke g dan ml. Batas minimum semua bahan = 0.");

  writeFileSync(path.join(process.cwd(), "laporan-impor.txt"), laporan.join("\n") + "\n", "utf8");
  console.log("\nLaporan juga disimpan di laporan-impor.txt");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());