// Berisi aturan validasi data bahan sebelum disimpan ke database.

export const SATUAN_DASAR = ["g", "ml", "pcs"] as const;
export type SatuanDasarNama = (typeof SATUAN_DASAR)[number];

export const NAMA_BAHAN_MAKS = 100;

// Data bahan yang diterima dari formulir.
export type IsianBahan = { nama: string; satuanDasar: string; stokMinimum: string };

// Hasil validasi berupa data yang valid atau pesan kesalahan.
export type HasilBahan =
  | { ok: true; nama: string; satuanDasar: SatuanDasarNama; stokMinimum: string }
  | { ok: false; errors: { nama?: string; satuanDasar?: string; stokMinimum?: string } };

// Mengubah input menjadi angka desimal dalam bentuk string.
export function bacaAngkaDesimal(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  if (Number(s) > 999_999_999.999) return null;
  return s;
}

// Memeriksa nama bahan, satuan, dan batas minimum.
export function validasiBahan(isian: IsianBahan): HasilBahan {
  const errors: { nama?: string; satuanDasar?: string; stokMinimum?: string } = {};

  // Validasi nama bahan.
  const nama = isian.nama.trim();
  if (nama === "") errors.nama = "Nama bahan wajib diisi";
  else if (nama.length > NAMA_BAHAN_MAKS) errors.nama = `Nama bahan maksimal ${NAMA_BAHAN_MAKS} karakter`;

  // Pastikan satuan sesuai pilihan yang tersedia.
  const satuan = SATUAN_DASAR.find((s) => s === isian.satuanDasar);
  if (!satuan) errors.satuanDasar = "Satuan dasar harus g, ml, atau pcs";

  // Validasi batas minimum, dengan nilai awal 0 jika kosong.
  const mentahBatas = isian.stokMinimum.trim() === "" ? "0" : isian.stokMinimum;
  const batas = bacaAngkaDesimal(mentahBatas);
  if (batas === null) {
    errors.stokMinimum = "Batas minimum harus angka 0 atau lebih (maksimal 3 angka di belakang koma)";
  }

  // Kembalikan pesan kesalahan jika ada data yang tidak valid.
  if (Object.keys(errors).length > 0 || !satuan || batas === null) return { ok: false, errors };
  return { ok: true, nama, satuanDasar: satuan, stokMinimum: batas };
}