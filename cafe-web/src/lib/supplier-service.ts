import { kunciNama } from "@/lib/impor";
import { ambilHargaSupplier, PESAN_GAGAL, type JenisGagal } from "@/lib/supplier";
import { prisma } from "@/lib/prisma";

export type HasilSinkron =
  | {
      ok: true;
      diperbarui: string; // Tanggal pembaruan harga dari Supplier.
      jumlahDiperbarui: number; // Jumlah bahan yang harganya berubah.
      tidakCocok: string[]; // Bahan Supplier yang tidak ditemukan di sistem.
      satuanBeda: string[]; // Bahan yang satuannya berbeda.
      dilewati: string[]; // Data Supplier yang tidak valid.
    }
  | { ok: false; jenis: JenisGagal; pesan: string };

export async function sinkronHarga(): Promise<HasilSinkron> {
  // 1. Mengambil data harga terbaru dari Supplier.
  const dariSupplier = await ambilHargaSupplier();
  if (!dariSupplier.ok) return dariSupplier;

  // 2. Mengambil bahan dari database untuk dicocokkan berdasarkan nama.
  //    Perbedaan huruf besar, kecil, dan spasi tidak dianggap berbeda.
  const bahanKita = await prisma.ingredient.findMany({
    select: { id: true, namaBahan: true, satuanDasar: true, hargaPerSatuanDasar: true, tanggalUpdateHarga: true },
  });
  const peta = new Map(bahanKita.map((b) => [kunciNama(b.namaBahan), b]));

  // Menggunakan tanggal dari Supplier dengan waktu 00:00 Jakarta.
  const tanggalBaru = new Date(`${dariSupplier.diperbarui}T00:00:00+07:00`);

  const tidakCocok: string[] = [];
  const satuanBeda: string[] = [];
  const perubahan: ReturnType<typeof prisma.ingredient.update>[] = [];

  for (const it of dariSupplier.item) {
    const bahan = peta.get(kunciNama(it.nama));
    if (!bahan) {
      tidakCocok.push(it.nama);
      continue;
    }
    // Harga hanya diperbarui jika satuan bahan dari Supplier dan sistem sama.
    if (bahan.satuanDasar !== it.satuanDasar) {
      satuanBeda.push(`${it.nama} (Supplier ${it.satuanDasar}, sistem ${bahan.satuanDasar})`);
      continue;
    }
    // Melewati bahan jika harga dan tanggal pembaruannya tidak berubah.
    const sama =
      bahan.hargaPerSatuanDasar.toFixed(4) === it.harga && bahan.tanggalUpdateHarga?.getTime() === tanggalBaru.getTime();
    if (sama) continue;

    perubahan.push(
      prisma.ingredient.update({
        where: { id: bahan.id },
        data: { hargaPerSatuanDasar: it.harga, tanggalUpdateHarga: tanggalBaru },
      }),
    );
  }

  // 3. Menyimpan semua perubahan harga sekaligus.
  try {
    if (perubahan.length > 0) await prisma.$transaction(perubahan);
  } catch {
    // Jika penyimpanan gagal, perubahan harga tidak diterapkan.
    return { ok: false, jenis: "STATUS_LAIN", pesan: "harga dari Supplier tidak dapat disimpan" };
  }

  return {
    ok: true,
    diperbarui: dariSupplier.diperbarui,
    jumlahDiperbarui: perubahan.length,
    tidakCocok,
    satuanBeda,
    dilewati: dariSupplier.dilewati,
  };
}

// Menyimpan hasil sinkronisasi selama 30 detik agar tidak terus meminta data ke Supplier.
const JEDA_MS = 30_000;
type Ingatan = { waktu: number; hasil: HasilSinkron };
// Menyimpan data sementara agar tetap tersedia saat Next.js memuat ulang berkas.
const g = globalThis as unknown as { __supplierIngatan?: Ingatan; __supplierSedang?: Promise<HasilSinkron> };

export async function pastikanHargaTerbaru(paksa = false): Promise<HasilSinkron> {
  const ingatan = g.__supplierIngatan;
  if (!paksa && ingatan && Date.now() - ingatan.waktu < JEDA_MS) return ingatan.hasil;

  // Jika proses sinkronisasi sedang berjalan, gunakan hasil dari proses tersebut.
  if (!g.__supplierSedang) {
    g.__supplierSedang = sinkronHarga()
      .then((hasil) => {
        g.__supplierIngatan = { waktu: Date.now(), hasil };
        return hasil;
      })
      .finally(() => {
        g.__supplierSedang = undefined;
      });
  }
  return g.__supplierSedang;
}

export { PESAN_GAGAL };