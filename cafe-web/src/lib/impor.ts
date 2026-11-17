// Mengolah data awal dari CSV (bahan.csv, menu.csv, resep.csv) dan data demo.
// Berisi fungsi untuk membaca, memeriksa, dan mengolah data sebelum disimpan ke database.
// Proses membaca file dan menyimpan ke database ada di prisma/impor.ts.
//
// Aturan pengolahan data:
// 1. Mengubah satuan bahan ke satuan dasar:
//    - kg menjadi g.
//    - liter menjadi ml.
//    - g, ml, dan pcs tetap.
//    - Stok dikalikan, sedangkan harga per satuan dibagi.
// 2. Nama bahan yang sama dianggap duplikat meskipun berbeda huruf besar/kecil atau spasi.
//    Baris pertama digunakan, sedangkan baris berikutnya ditolak.
// 3. Nama bahan pada resep dicocokkan dengan bahan.csv.
//    - Pertama, mencari nama yang sama.
//    - Jika tidak ditemukan, mencari nama yang mirip.
//    - Jika ada beberapa kemungkinan yang sama, data ditolak.
//    - Angka pada nama harus tetap sama, misalnya Gelas 12 oz tidak boleh dianggap Gelas 16 oz.
// 4. Bahan resep yang tidak ada di bahan.csv tidak akan diimpor.
// 5. Stok awal bahan tidak boleh kurang dari 0.
// 6. Baris yang datanya tidak valid dilewati dan dilaporkan. Proses impor tetap berjalan.

import { formatSkala, parseSkala } from "./uang";

// ------------------------------------------------------------------ BACA CSV
export type BarisCsv = { nomor: number; data: Record<string, string> };

// Membaca data CSV dan memisahkan setiap kolom serta baris.
// Mendukung tanda kutip, baris Windows/Linux, dan BOM.
// Nomor baris disimpan agar kesalahan mudah ditemukan.
export function bacaCsv(teks: string): BarisCsv[] {
  const t = teks.replace(/^﻿/, "");
  const records: { nomor: number; sel: string[] }[] = [];
  let sel: string[] = [];
  let sekarang = "";
  let dalamKutip = false;
  let nomorBaris = 1;
  let nomorMulai = 1;

  const akhiriSel = () => {
    sel.push(sekarang);
    sekarang = "";
  };
  const akhiriRecord = () => {
    akhiriSel();
    records.push({ nomor: nomorMulai, sel });
    sel = [];
  };

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dalamKutip) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          sekarang += '"'; // Dua tanda kutip berurutan dibaca sebagai satu tanda kutip.
          i++;
        } else dalamKutip = false;
      } else {
        if (c === "\n") nomorBaris++;
        sekarang += c;
      }
    } else if (c === '"') dalamKutip = true;
    else if (c === ",") akhiriSel();
    else if (c === "\r") {
      // Mengabaikan karakter akhir baris Windows.
    } else if (c === "\n") {
      akhiriRecord();
      nomorBaris++;
      nomorMulai = nomorBaris;
    } else sekarang += c;
  }
  if (sekarang !== "" || sel.length > 0) akhiriRecord(); // Memproses baris terakhir meskipun tanpa enter.

  if (records.length === 0) return [];
  const judul = records[0].sel.map((j) => j.trim().toLowerCase());
  return records
    .slice(1)
    .filter((r) => r.sel.some((s) => s.trim() !== "")) // Melewati baris yang kosong.
    .map((r) => ({ nomor: r.nomor, data: Object.fromEntries(judul.map((j, i) => [j, (r.sel[i] ?? "").trim()])) }));
}

// ------------------------------------------------------------------ SATUAN
export type SatuanDasar = "g" | "ml" | "pcs";

// Daftar satuan yang dikenal beserta satuan dasar dan faktor konversinya.
const SATUAN: Record<string, { dasar: SatuanDasar; faktor: bigint }> = {
  kg: { dasar: "g", faktor: 1000n },
  kilogram: { dasar: "g", faktor: 1000n },
  g: { dasar: "g", faktor: 1n },
  gr: { dasar: "g", faktor: 1n },
  gram: { dasar: "g", faktor: 1n },
  l: { dasar: "ml", faktor: 1000n },
  lt: { dasar: "ml", faktor: 1000n },
  liter: { dasar: "ml", faktor: 1000n },
  ml: { dasar: "ml", faktor: 1n },
  mililiter: { dasar: "ml", faktor: 1n },
  pcs: { dasar: "pcs", faktor: 1n },
  pc: { dasar: "pcs", faktor: 1n },
  buah: { dasar: "pcs", faktor: 1n },
};

export function cariSatuan(teks: string): { dasar: SatuanDasar; faktor: bigint } | null {
  return SATUAN[teks.trim().toLowerCase()] ?? null;
}

// ------------------------------------------------------------------ NAMA
// Merapikan nama dengan menghapus spasi pinggir dan spasi berlebih.
export const rapikanNama = (s: string): string => s.trim().replace(/\s+/g, " ");
// Membuat nama menjadi huruf kecil agar mudah dibandingkan.
export const kunciNama = (s: string): string => rapikanNama(s).toLowerCase();

// Menghitung perbedaan antara dua nama berdasarkan perubahan huruf.
export function jarakEdit(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const biaya = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + biaya);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // Menghitung dua huruf yang tertukar.
      }
    }
  }
  return d[a.length][b.length];
}

// ------------------------------------------------------------------ ANGKA
// Mengubah teks angka positif menjadi bilangan bulat sesuai skala.
// Titik atau satu koma dapat digunakan sebagai pemisah desimal.
export function bacaAngkaSkala(teks: string, skala: number): bigint | null {
  let s = teks.trim();
  if (/^\d+,\d+$/.test(s)) s = s.replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return parseSkala(s, skala);
}

// Batas maksimal angka sesuai kapasitas kolom database.
const MAKS_STOK = 999_999_999_999n; // DECIMAL(12,3)
const MAKS_HARGA_BAHAN = 99_999_999_999_999n; // DECIMAL(14,4)
const MAKS_HARGA_MENU = 999_999_999_999n; // DECIMAL(12,2)

export type Ditolak = { baris: number; alasan: string; isi: string };
const isiBaris = (b: BarisCsv) => Object.values(b.data).join(",");

// ------------------------------------------------------------------ BAHAN
export type BahanImpor = {
  kode: string;
  nama: string;
  satuanAsal: string; // Satuan asli yang tertulis di CSV.
  satuanDasar: SatuanDasar;
  stok: string; // Stok setelah diubah ke satuan dasar.
  harga: string; // Harga setelah diubah ke satuan dasar.
};

// Memeriksa dan mengolah data bahan dari CSV.
export function prosesBahan(rows: BarisCsv[]): { siap: BahanImpor[]; ditolak: Ditolak[] } {
  const siap: BahanImpor[] = [];
  const ditolak: Ditolak[] = [];
  const sudah = new Set<string>();

  for (const r of rows) {
    const tolak = (alasan: string) => ditolak.push({ baris: r.nomor, alasan, isi: isiBaris(r) });
    const nama = rapikanNama(r.data.nama_bahan ?? "");
    if (nama === "") { tolak("nama bahan kosong"); continue; }
    if (nama.length > 100) { tolak("nama bahan lebih dari 100 karakter"); continue; }

    const satuan = cariSatuan(r.data.satuan ?? "");
    if (!satuan) { tolak(`satuan tidak dikenal: "${r.data.satuan ?? ""}"`); continue; }

    const stokAsal = bacaAngkaSkala(r.data.stok_awal ?? "", 3);
    if (stokAsal === null) { tolak(`stok awal bukan angka yang valid: "${r.data.stok_awal ?? ""}"`); continue; }
    const hargaAsal = bacaAngkaSkala(r.data.harga_per_satuan ?? "", 4);
    if (hargaAsal === null) { tolak(`harga bukan angka yang valid: "${r.data.harga_per_satuan ?? ""}"`); continue; }

    // Mengubah stok dan harga ke satuan dasar.
    const stok = stokAsal * satuan.faktor;
    const harga = (hargaAsal + satuan.faktor / 2n) / satuan.faktor; // Membagi harga dan membulatkannya.
    if (stok > MAKS_STOK || harga > MAKS_HARGA_BAHAN) { tolak("angka terlalu besar"); continue; }

    // Menolak nama bahan yang sudah pernah ditemukan.
    const kunci = kunciNama(nama);
    if (sudah.has(kunci)) { tolak(`nama bahan ganda ("${nama}" sudah ada di baris sebelumnya)`); continue; }
    sudah.add(kunci);

    siap.push({
      kode: (r.data.kode ?? "").trim(),
      nama,
      satuanAsal: (r.data.satuan ?? "").trim(),
      satuanDasar: satuan.dasar,
      stok: formatSkala(stok, 3),
      harga: formatSkala(harga, 4),
    });
  }
  return { siap, ditolak };
}

// ------------------------------------------------------------------ MENU
export type MenuImpor = { kode: string; nama: string; kategori: string | null; hargaJual: string };

// Memeriksa dan mengolah data menu dari CSV.
export function prosesMenu(rows: BarisCsv[]): { siap: MenuImpor[]; ditolak: Ditolak[] } {
  const siap: MenuImpor[] = [];
  const ditolak: Ditolak[] = [];
  const kodeSudah = new Set<string>();
  const namaSudah = new Set<string>();

  for (const r of rows) {
    const tolak = (alasan: string) => ditolak.push({ baris: r.nomor, alasan, isi: isiBaris(r) });
    const kode = (r.data.kode ?? "").trim();
    const nama = rapikanNama(r.data.nama_menu ?? "");
    if (kode === "") { tolak("kode menu kosong"); continue; }
    if (nama === "") { tolak("nama menu kosong"); continue; }
    if (nama.length > 100) { tolak("nama menu lebih dari 100 karakter"); continue; }

    const harga = bacaAngkaSkala(r.data.harga_jual ?? "", 2);
    if (harga === null) { tolak(`harga jual bukan angka yang valid: "${r.data.harga_jual ?? ""}"`); continue; }
    if (harga > MAKS_HARGA_MENU) { tolak("harga jual terlalu besar"); continue; }

    // Menolak kode dan nama menu yang sudah pernah digunakan.
    if (kodeSudah.has(kode)) { tolak(`kode menu ganda (${kode})`); continue; }
    if (namaSudah.has(kunciNama(nama))) { tolak(`nama menu ganda ("${nama}")`); continue; }
    kodeSudah.add(kode);
    namaSudah.add(kunciNama(nama));

    const kategori = rapikanNama(r.data.kategori ?? "");
    siap.push({ kode, nama, kategori: kategori === "" ? null : kategori.slice(0, 50), hargaJual: formatSkala(harga, 2) });
  }
  return { siap, ditolak };
}

// ------------------------------------------------------------------ RESEP
export type ResepImpor = { kodeMenu: string; namaBahan: string; jumlah: string };
export type Cocokan = { baris: number; dari: string; ke: string };

// Mencari nama bahan yang paling sesuai dengan nama pada resep.
function cocokkanBahan(
  namaResep: string,
  bahan: { nama: string; kunci: string }[],
): { bahan: { nama: string; kunci: string }; mirip: boolean } | { gagal: string } {
  const kunci = kunciNama(namaResep);

  // 1. Mencari nama yang sama setelah dirapikan.
  const persis = bahan.find((b) => b.kunci === kunci);
  if (persis) return { bahan: persis, mirip: false };

  // 2. Jika tidak ditemukan, mencari nama yang mirip.
  // Batas perbedaan 1 huruf, atau 2 huruf untuk nama yang panjang.
  const batas = kunci.length >= 12 ? 2 : 1;
  const angka = (s: string) => s.replace(/\D/g, ""); // Mengambil angka yang ada di dalam nama.
  const calon = bahan
    .filter((b) => angka(b.kunci) === angka(kunci)) // Memastikan angka pada nama tetap sama.
    .map((b) => ({ b, jarak: jarakEdit(kunci, b.kunci) }))
    .filter((c) => c.jarak <= batas)
    .sort((x, y) => x.jarak - y.jarak);

  if (calon.length === 0) return { gagal: "bahan tidak terdaftar di bahan.csv" };
  if (calon.length > 1 && calon[0].jarak === calon[1].jarak) {
    return { gagal: `nama ambigu, mirip dengan: ${calon.map((c) => c.b.nama).join(" / ")}` };
  }
  return { bahan: calon[0].b, mirip: true };
}

export function prosesResep(
  rows: BarisCsv[],
  kodeMenuAda: Set<string>,
  daftarBahan: BahanImpor[],
): { siap: ResepImpor[]; ditolak: Ditolak[]; dicocokkan: Cocokan[] } {
  const siap: ResepImpor[] = [];
  const ditolak: Ditolak[] = [];
  const dicocokkan: Cocokan[] = [];
  const sudah = new Set<string>();
  const bahan = daftarBahan.map((b) => ({ nama: b.nama, kunci: kunciNama(b.nama) }));
  const dasarBahan = new Map(daftarBahan.map((b) => [kunciNama(b.nama), b.satuanDasar]));

  // Memeriksa setiap baris resep dari CSV.
  for (const r of rows) {
    const tolak = (alasan: string) => ditolak.push({ baris: r.nomor, alasan, isi: isiBaris(r) });
    const kodeMenu = (r.data.kode_menu ?? "").trim();
    if (!kodeMenuAda.has(kodeMenu)) { tolak(`kode menu "${kodeMenu}" tidak ada di menu.csv`); continue; }

    const satuan = cariSatuan(r.data.satuan ?? "");
    if (!satuan) { tolak(`satuan tidak dikenal: "${r.data.satuan ?? ""}"`); continue; }
    const takaran = bacaAngkaSkala(r.data.takaran ?? "", 3);
    if (takaran === null || takaran === 0n) { tolak(`takaran harus angka lebih dari 0: "${r.data.takaran ?? ""}"`); continue; }

    // Mencocokkan nama bahan resep dengan daftar bahan yang tersedia.
    const hasil = cocokkanBahan(r.data.nama_bahan ?? "", bahan);
    if ("gagal" in hasil) { tolak(`"${r.data.nama_bahan ?? ""}": ${hasil.gagal}`); continue; }

    // Memastikan satuan resep sesuai dengan satuan dasar bahan.
    if (dasarBahan.get(hasil.bahan.kunci) !== satuan.dasar) {
      tolak(`satuan resep (${r.data.satuan}) tidak cocok dengan satuan dasar bahan ${hasil.bahan.nama} (${dasarBahan.get(hasil.bahan.kunci)})`);
      continue;
    }
    const jumlah = takaran * satuan.faktor;
    if (jumlah > MAKS_STOK) { tolak("takaran terlalu besar"); continue; }

    // Jika bahan yang sama muncul dua kali pada satu menu, hanya baris pertama yang digunakan.
    const kunciPasang = `${kodeMenu}|${hasil.bahan.kunci}`;
    if (sudah.has(kunciPasang)) { tolak(`bahan ${hasil.bahan.nama} sudah ada di resep ${kodeMenu}`); continue; }
    sudah.add(kunciPasang);

    // Mencatat nama bahan yang berhasil dicocokkan dengan nama yang mirip.
    if (hasil.mirip) dicocokkan.push({ baris: r.nomor, dari: (r.data.nama_bahan ?? "").trim(), ke: hasil.bahan.nama });
    siap.push({ kodeMenu, namaBahan: hasil.bahan.nama, jumlah: formatSkala(jumlah, 3) });
  }
  return { siap, ditolak, dicocokkan };
}

// ------------------------------------------------------------------ SEEDER DEMO
// Mengubah jumlah dan satuan ke satuan dasar bahan.
// Mengembalikan null jika jumlah atau satuannya tidak valid.
export function konversiKeSatuanDasar(jumlahTeks: string, satuanTeks: string, dasarBahan: SatuanDasar): string | null {
  const satuan = cariSatuan(satuanTeks);
  const jumlah = bacaAngkaSkala(jumlahTeks, 3);
  if (!satuan || jumlah === null || satuan.dasar !== dasarBahan) return null;
  const hasil = jumlah * satuan.faktor;
  return hasil > MAKS_STOK ? null : formatSkala(hasil, 3);
}