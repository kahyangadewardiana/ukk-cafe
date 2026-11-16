import { parseSkala, SKALA_STOK } from "./uang";


export const SERVICE_PERSEN = 5n;
export const PAJAK_PERSEN = 10n;

export type Biaya = { subtotal: bigint; service: bigint; pajak: bigint; total: bigint };

export function hitungBiaya(subtotalSen: bigint): Biaya {
  // "+ 50n" lalu dibagi 100 = pembulatan ke terdekat (pembagian bigint membuang sisa).
  const service = (subtotalSen * SERVICE_PERSEN + 50n) / 100n;
  const pajak = ((subtotalSen + service) * PAJAK_PERSEN + 50n) / 100n;
  return { subtotal: subtotalSen, service, pajak, total: subtotalSen + service + pajak };
}

// ------------------------------------------------------------------ KEBUTUHAN BAHAN
// Satu baris resep: butuh bahan nomor sekian, sebanyak sekian "mili" untuk 1 porsi.
export type ResepMili = { ingredientId: number; takaranMili: bigint };
// Satu item pesanan: berapa porsi + resep menu itu.
export type ItemDenganResep = { jumlah: number; resep: ResepMili[] };

// Kebutuhan GABUNGAN seluruh item. Bahan yang sama dipakai banyak menu -> dijumlahkan.
// Contoh: Latte x2 (susu 150) + Cappuccino x1 (susu 100) -> susu butuh 2x150 + 100 = 400.
export function hitungKebutuhan(items: ItemDenganResep[]): Map<number, bigint> {
  const total = new Map<number, bigint>();
  for (const item of items) {
    for (const r of item.resep) {
      const pakai = r.takaranMili * BigInt(item.jumlah); // takaran x jumlah porsi
      total.set(r.ingredientId, (total.get(r.ingredientId) ?? 0n) + pakai);
    }
  }
  return total;
}

export type Kekurangan = { ingredientId: number; dibutuhkanMili: bigint; tersediaMili: bigint };

// Bandingkan kebutuhan dengan stok. Yang stoknya kurang dicatat (untuk ditampilkan ke Kasir).
// Stok SAMA dengan kebutuhan = cukup (stok jadi 0, itu boleh).
export function cariKekurangan(kebutuhan: Map<number, bigint>, stok: Map<number, bigint>): Kekurangan[] {
  const hasil: Kekurangan[] = [];
  for (const [ingredientId, dibutuhkanMili] of kebutuhan) {
    const tersediaMili = stok.get(ingredientId) ?? 0n;
    if (tersediaMili < dibutuhkanMili) hasil.push({ ingredientId, dibutuhkanMili, tersediaMili });
  }
  return hasil.sort((a, b) => a.ingredientId - b.ingredientId); // urutan tetap supaya mudah dibaca
}

// Ubah takaran dari database ("18" atau "18.500") jadi mili.
export const takaranKeMili = (nilai: { toString(): string }): bigint => parseSkala(nilai, SKALA_STOK);

// ------------------------------------------------------------------ STATUS
export type StatusPesanan = "BARU" | "DIPROSES" | "SELESAI" | "DIBATALKAN";

export const LABEL_STATUS_PESANAN: Record<StatusPesanan, string> = {
  BARU: "Baru",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

// Status berjenjang: Baru -> Diproses -> Selesai. Tidak boleh loncat, tidak boleh mundur.
// Mengembalikan status berikutnya, atau null kalau sudah tidak bisa maju.
export function statusBerikut(sekarang: StatusPesanan): "DIPROSES" | "SELESAI" | null {
  if (sekarang === "BARU") return "DIPROSES";
  if (sekarang === "DIPROSES") return "SELESAI";
  return null;
}

// Batal hanya boleh saat Baru. Setelah Diproses minumannya sudah dibuat, bahan tidak bisa kembali.
export const bolehBatal = (sekarang: StatusPesanan): boolean => sekarang === "BARU";

// Nomor pesanan yang tampil di struk. id 7 -> "KS-0007".
export const nomorPesananDariId = (id: number): string => "KS-" + String(id).padStart(4, "0");

// ------------------------------------------------------------------ PEMERIKSAAN ISIAN
export const MEJA_MIN = 1;
export const MEJA_MAKS = 10;
export const JUMLAH_MAKS = 999; // batas wajar satu item (supaya angkanya tidak ngawur)
export const METODE = ["TUNAI", "QRIS"] as const;
export type Metode = (typeof METODE)[number];

export type IsianPesanan = {
  nomorMeja: string;
  metode: string;
  items: { menuId: string; jumlah: string }[];
};
export type ErrorPesanan = { nomorMeja?: string; metode?: string; items?: string };

export type HasilIsianPesanan =
  | { ok: true; nomorMeja: number; metode: Metode; items: { menuId: number; jumlah: number }[] }
  | { ok: false; errors: ErrorPesanan };

export function validasiIsianPesanan(isian: IsianPesanan): HasilIsianPesanan {
  const errors: ErrorPesanan = {};

  // NOMOR MEJA: bilangan bulat 1 sampai 10. Di luar itu ditolak.
  const mejaTeks = isian.nomorMeja.trim();
  const meja = /^\d+$/.test(mejaTeks) ? Number(mejaTeks) : NaN;
  if (mejaTeks === "") errors.nomorMeja = "Pilih nomor meja";
  else if (!(meja >= MEJA_MIN && meja <= MEJA_MAKS)) errors.nomorMeja = `Nomor meja harus 1 sampai ${MEJA_MAKS}`;

  // METODE BAYAR: Tunai atau QRIS.
  const metode = METODE.find((m) => m === isian.metode);
  if (!metode) errors.metode = "Pilih metode bayar (Tunai atau QRIS)";

  // ITEM: minimal 1. Tiap item: nomor menu bulat, jumlah bulat 1..999.
  // Menu yang sama muncul dua kali -> digabung (jumlahnya dijumlahkan).
  const gabung = new Map<number, number>();
  let itemSalah = false;
  for (const it of isian.items) {
    const menuId = /^\d+$/.test(it.menuId.trim()) ? Number(it.menuId) : NaN;
    const jumlah = /^\d+$/.test(it.jumlah.trim()) ? Number(it.jumlah) : NaN;
    if (!Number.isInteger(menuId) || !(jumlah >= 1 && jumlah <= JUMLAH_MAKS)) {
      itemSalah = true;
      continue;
    }
    gabung.set(menuId, (gabung.get(menuId) ?? 0) + jumlah);
  }
  if (isian.items.length === 0) errors.items = "Pilih minimal 1 menu";
  else if (itemSalah) errors.items = `Jumlah tiap menu harus bilangan bulat 1 sampai ${JUMLAH_MAKS}`;
  else if ([...gabung.values()].some((j) => j > JUMLAH_MAKS)) errors.items = `Jumlah tiap menu maksimal ${JUMLAH_MAKS}`;

  if (Object.keys(errors).length > 0 || !metode) return { ok: false, errors };
  return {
    ok: true,
    nomorMeja: meja,
    metode,
    items: [...gabung].map(([menuId, jumlah]) => ({ menuId, jumlah })),
  };
}