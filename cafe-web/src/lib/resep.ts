// FILE INI: Mengatur aturan validasi resep menu.
//
// Aturan resep:
// - Minimal memiliki 1 bahan.
// - Bahan harus terdaftar di database.
// - Bahan yang sama tidak boleh dimasukkan dua kali.
// - Takaran harus lebih dari 0 dengan maksimal 3 angka desimal.

export type BarisIsian = { bahanId: string; jumlah: string };
export type ErrorBaris = { bahanId?: string; jumlah?: string };

export type HasilResep =
  | { ok: true; baris: { bahanId: number; jumlah: string }[] }
  | { ok: false; message?: string; errorsBaris: ErrorBaris[] };

// Memeriksa dan merapikan format takaran.
export function bacaTakaran(mentah: string): string | null {
  const s = mentah.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,3})?$/.test(s)) return null;
  const n = Number(s);
  if (n <= 0 || n > 999_999_999.999) return null;
  return s;
}

// Memeriksa bahan dan takaran yang dimasukkan ke dalam resep.
export function validasiResep(isian: BarisIsian[], idBahanYangAda: Set<number>): HasilResep {
  // Resep tidak boleh kosong.
  if (isian.length === 0) {
    return { ok: false, message: "Resep minimal punya 1 bahan", errorsBaris: [] };
  }

  const errorsBaris: ErrorBaris[] = isian.map(() => ({}));
  const baris: { bahanId: number; jumlah: string }[] = [];
  const sudahDipakai = new Set<number>(); // Menyimpan ID bahan yang sudah dipilih.
  let adaSalah = false;

  isian.forEach((b, i) => {
    const err = errorsBaris[i];
    const id = b.bahanId.trim() === "" ? NaN : Number(b.bahanId);

    // Memastikan bahan dipilih, terdaftar, dan tidak duplikat.
    if (!Number.isInteger(id)) {
      err.bahanId = "Pilih bahan";
    } else if (!idBahanYangAda.has(id)) {
      err.bahanId = "Bahan tidak terdaftar";
    } else if (sudahDipakai.has(id)) {
      err.bahanId = "Bahan ini sudah ada di resep";
    } else {
      sudahDipakai.add(id);
    }

    // Memastikan takaran berupa angka lebih dari 0.
    const takaran = bacaTakaran(b.jumlah);
    if (takaran === null) err.jumlah = "Takaran harus angka lebih dari 0 (maksimal 3 angka di belakang koma)";

    // Menyimpan baris jika tidak memiliki kesalahan.
    if (err.bahanId || err.jumlah) adaSalah = true;
    else baris.push({ bahanId: id, jumlah: takaran as string });
  });

  // Mengembalikan hasil validasi.
  if (adaSalah) return { ok: false, errorsBaris };
  return { ok: true, baris };
}