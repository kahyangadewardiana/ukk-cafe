import { parseSkala, SKALA_STOK } from "./uang";

export const SERVICE_PERSEN = 5n;
export const PAJAK_PERSEN = 10n;

export type Biaya = { subtotal: bigint; service: bigint; pajak: bigint; total: bigint };

export function hitungBiaya(subtotalSen: bigint): Biaya {
  // Menghitung biaya layanan dan pajak dengan pembulatan.
  const service = (subtotalSen * SERVICE_PERSEN + 50n) / 100n;
  const pajak = ((subtotalSen + service) * PAJAK_PERSEN + 50n) / 100n;
  return { subtotal: subtotalSen, service, pajak, total: subtotalSen + service + pajak };
}

// ------------------------------------------------------------------ KEBUTUHAN BAHAN
// Data bahan yang dibutuhkan untuk membuat satu porsi menu.
export type ResepMili = { ingredientId: number; takaranMili: bigint };
// Data jumlah pesanan dan resep menu.
export type ItemDenganResep = { jumlah: number; resep: ResepMili[] };

// Menghitung total kebutuhan bahan dari semua menu yang dipesan.
// Jika beberapa menu memakai bahan yang sama, kebutuhannya dijumlahkan.
export function hitungKebutuhan(items: ItemDenganResep[]): Map<number, bigint> {
  const total = new Map<number, bigint>();
  for (const item of items) {
    for (const r of item.resep) {
      const pakai = r.takaranMili * BigInt(item.jumlah); // Kebutuhan per porsi dikali jumlah pesanan.
      total.set(r.ingredientId, (total.get(r.ingredientId) ?? 0n) + pakai);
    }
  }
  return total;
}

export type Kekurangan = { ingredientId: number; dibutuhkanMili: bigint; tersediaMili: bigint };

// Memeriksa bahan yang stoknya kurang dari jumlah yang dibutuhkan.
// Stok yang jumlahnya sama dengan kebutuhan tetap dianggap cukup.
export function cariKekurangan(kebutuhan: Map<number, bigint>, stok: Map<number, bigint>): Kekurangan[] {
  const hasil: Kekurangan[] = [];
  for (const [ingredientId, dibutuhkanMili] of kebutuhan) {
    const tersediaMili = stok.get(ingredientId) ?? 0n;
    if (tersediaMili < dibutuhkanMili) hasil.push({ ingredientId, dibutuhkanMili, tersediaMili });
  }
  return hasil.sort((a, b) => a.ingredientId - b.ingredientId); // Mengurutkan berdasarkan ID bahan.
}

// Mengubah takaran bahan dari database menjadi satuan mili.
export const takaranKeMili = (nilai: { toString(): string }): bigint => parseSkala(nilai, SKALA_STOK);

// ------------------------------------------------------------------ STATUS
export type StatusPesanan = "BARU" | "DIPROSES" | "SELESAI" | "DIBATALKAN";

export const LABEL_STATUS_PESANAN: Record<StatusPesanan, string> = {
  BARU: "Baru",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

// Mengatur urutan perubahan status pesanan.
// Status hanya bisa maju dari Baru ke Diproses, lalu Selesai.
export function statusBerikut(sekarang: StatusPesanan): "DIPROSES" | "SELESAI" | null {
  if (sekarang === "BARU") return "DIPROSES";
  if (sekarang === "DIPROSES") return "SELESAI";
  return null;
}

// Pesanan hanya bisa dibatalkan saat statusnya masih Baru.
export const bolehBatal = (sekarang: StatusPesanan): boolean => sekarang === "BARU";

// Membuat nomor pesanan untuk ditampilkan pada struk.
// Contoh: ID 7 menjadi "KS-0007".
export const nomorPesananDariId = (id: number): string => "KS-" + String(id).padStart(4, "0");

// ------------------------------------------------------------------ PEMERIKSAAN ISIAN
export const MEJA_MIN = 1;
export const MEJA_MAKS = 10;
export const JUMLAH_MAKS = 999; // Batas maksimal jumlah untuk satu menu.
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

  // Memeriksa nomor meja harus berupa angka bulat dari 1 sampai 10.
  const mejaTeks = isian.nomorMeja.trim();
  const meja = /^\d+$/.test(mejaTeks) ? Number(mejaTeks) : NaN;
  if (mejaTeks === "") errors.nomorMeja = "Pilih nomor meja";
  else if (!(meja >= MEJA_MIN && meja <= MEJA_MAKS)) errors.nomorMeja = `Nomor meja harus 1 sampai ${MEJA_MAKS}`;

  // Memeriksa metode pembayaran yang dipilih.
  const metode = METODE.find((m) => m === isian.metode);
  if (!metode) errors.metode = "Pilih metode bayar (Tunai atau QRIS)";

  // Memeriksa menu dan jumlah yang dipesan.
  // Jika menu yang sama dipilih beberapa kali, jumlahnya akan digabung.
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

  // Mengembalikan hasil validasi dan data pesanan jika semua isian benar.
  if (Object.keys(errors).length > 0 || !metode) return { ok: false, errors };
  return {
    ok: true,
    nomorMeja: meja,
    metode,
    items: [...gabung].map(([menuId, jumlah]) => ({ menuId, jumlah })),
  };
}