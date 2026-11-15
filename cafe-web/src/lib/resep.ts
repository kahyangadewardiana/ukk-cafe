// FILE INI: aturan untuk resep (daftar bahan + takaran untuk 1 porsi menu).
//
// Aturan:
//  - Resep minimal punya 1 bahan (menu tanpa resep tidak bisa dipesan).
//  - Bahan harus sudah terdaftar di Kelola Bahan (bahan asal-asalan ditolak).
//  - Satu bahan tidak boleh muncul dua kali di resep yang sama.
//  - Takaran harus lebih dari 0, paling banyak 3 angka di belakang koma (sama seperti stok).

export type BarisIsian = { bahanId: string; jumlah: string };
export type ErrorBaris = { bahanId?: string; jumlah?: string };

export type HasilResep =
  | { ok: true; baris: { bahanId: number; jumlah: string }[] }
  | { ok: false; message?: string; errorsBaris: ErrorBaris[] };

// Ubah tulisan takaran jadi tulisan angka rapi. Harus > 0. Boleh koma atau titik.
export function bacaTakaran(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  if (n <= 0 || n > 999_999_999.999) return null;
  return s;
}

// "idBahanYangAda" = nomor bahan yang benar-benar ada di database (diambil oleh pemanggil).
export function validasiResep(isian: BarisIsian[], idBahanYangAda: Set<number>): HasilResep {
  if (isian.length === 0) {
    return { ok: false, message: "Resep minimal punya 1 bahan", errorsBaris: [] };
  }

  const errorsBaris: ErrorBaris[] = isian.map(() => ({}));
  const baris: { bahanId: number; jumlah: string }[] = [];
  const sudahDipakai = new Set<number>(); // untuk mendeteksi bahan kembar
  let adaSalah = false;

  isian.forEach((b, i) => {
    const err = errorsBaris[i];
    const id = b.bahanId.trim() === "" ? NaN : Number(b.bahanId);

    // 1. BAHAN: harus dipilih, dan harus terdaftar.
    if (!Number.isInteger(id)) {
      err.bahanId = "Pilih bahan";
    } else if (!idBahanYangAda.has(id)) {
      err.bahanId = "Bahan tidak terdaftar";
    } else if (sudahDipakai.has(id)) {
      err.bahanId = "Bahan ini sudah ada di resep";
    } else {
      sudahDipakai.add(id);
    }

    // 2. TAKARAN: angka lebih dari 0.
    const takaran = bacaTakaran(b.jumlah);
    if (takaran === null) err.jumlah = "Takaran harus angka lebih dari 0 (maksimal 3 angka di belakang koma)";

    if (err.bahanId || err.jumlah) adaSalah = true;
    else baris.push({ bahanId: id, jumlah: takaran as string });
  });

  if (adaSalah) return { ok: false, errorsBaris };
  return { ok: true, baris };
}
