// FILE INI: aturan untuk data bahan. Isinya "pemeriksa" yang berjalan di server.
// Tidak ada hubungan dengan database atau tampilan, jadi gampang diuji.
//
// Aturan dari soal:
//  - Satuan dasar bahan hanya boleh: g, ml, atau pcs.
//  - Nama bahan tidak boleh ganda. Beda huruf besar/kecil dan spasi di awal/akhir dianggap SAMA.
//    (Pengecekan ganda ada di actions.ts karena butuh database. Di sini kita hanya merapikan nama.)
//  - Batas minimum diatur Manajer per bahan, dalam satuan dasar bahan itu.

export const SATUAN_DASAR = ["g", "ml", "pcs"] as const;
export type SatuanDasarNama = (typeof SATUAN_DASAR)[number];

export const NAMA_BAHAN_MAKS = 100; // sesuai lebar kolom di database (VARCHAR 100)

// Isian mentah dari formulir. Semua berupa tulisan, belum dicek.
export type IsianBahan = { nama: string; satuanDasar: string; stokMinimum: string };

export type HasilBahan =
  | { ok: true; nama: string; satuanDasar: SatuanDasarNama; stokMinimum: string }
  | { ok: false; errors: { nama?: string; satuanDasar?: string; stokMinimum?: string } };

// Ubah tulisan jadi angka. Boleh pakai koma atau titik: "0,5" dan "0.5" sama-sama jadi 0.5.
// Yang ditolak: kosong, huruf, minus, dan angka dengan lebih dari 3 angka di belakang koma.
// Hasilnya tetap berupa TULISAN ("0.5") karena database menyimpan desimal dari tulisan, bukan dari
// angka JavaScript (angka JavaScript bisa meleset, misalnya 0.1 + 0.2).
export function bacaAngkaDesimal(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  // Database kita muat sampai 999.999.999,999 (DECIMAL 12,3). Lebih dari itu ditolak.
  if (Number(s) > 999_999_999.999) return null;
  return s;
}

export function validasiBahan(isian: IsianBahan): HasilBahan {
  const errors: { nama?: string; satuanDasar?: string; stokMinimum?: string } = {};

  // 1. NAMA: buang spasi di depan dan belakang. Tidak boleh kosong, tidak boleh kepanjangan.
  const nama = isian.nama.trim();
  if (nama === "") errors.nama = "Nama bahan wajib diisi";
  else if (nama.length > NAMA_BAHAN_MAKS) errors.nama = `Nama bahan maksimal ${NAMA_BAHAN_MAKS} karakter`;

  // 2. SATUAN: harus salah satu dari g, ml, pcs.
  const satuan = SATUAN_DASAR.find((s) => s === isian.satuanDasar);
  if (!satuan) errors.satuanDasar = "Satuan dasar harus g, ml, atau pcs";

  // 3. BATAS MINIMUM: angka 0 atau lebih. Kalau dikosongkan, dianggap 0 (sesuai soal: batas awal 0).
  const mentahBatas = isian.stokMinimum.trim() === "" ? "0" : isian.stokMinimum;
  const batas = bacaAngkaDesimal(mentahBatas);
  if (batas === null) {
    errors.stokMinimum = "Batas minimum harus angka 0 atau lebih (maksimal 3 angka di belakang koma)";
  }

  // Kalau ada yang salah, kembalikan semua pesan salahnya sekaligus.
  if (Object.keys(errors).length > 0 || !satuan || batas === null) return { ok: false, errors };
  return { ok: true, nama, satuanDasar: satuan, stokMinimum: batas };
}