import { tanggalAsli } from "./stok-masuk";

export type SatuanSupplier = "g" | "ml" | "pcs";
export type ItemSupplier = { kode: string; nama: string; satuanDasar: SatuanSupplier; harga: string }; // Harga bahan, contoh: "185.4000"

// Jenis kesalahan yang mungkin terjadi saat mengambil data Supplier.
export type JenisGagal = "KONFIGURASI" | "KEY_DITOLAK" | "TIDAK_TERHUBUNG" | "BALASAN_TIDAK_VALID" | "STATUS_LAIN";

export type HasilSupplier =
  | { ok: true; diperbarui: string; item: ItemSupplier[]; dilewati: string[] }
  | { ok: false; jenis: JenisGagal; pesan: string };

// Pesan kesalahan yang aman ditampilkan kepada Manajer tanpa membocorkan API key.
export const PESAN_GAGAL: Record<JenisGagal, string> = {
  KONFIGURASI: "alamat atau API key Supplier belum diisi di konfigurasi",
  KEY_DITOLAK: "API key ditolak oleh Supplier",
  TIDAK_TERHUBUNG: "tidak dapat terhubung ke Supplier",
  BALASAN_TIDAK_VALID: "balasan Supplier tidak dapat dibaca",
  STATUS_LAIN: "Supplier membalas dengan kesalahan",
};

const gagal = (jenis: JenisGagal): HasilSupplier => ({ ok: false, jenis, pesan: PESAN_GAGAL[jenis] });

const SATUAN_OK = new Set(["g", "ml", "pcs"]);
const MAKS_HARGA = 9_999_999_999.9999; // Batas harga sesuai tipe DECIMAL(14,4)

// Memeriksa data dari Supplier.
// Jika data utama rusak, seluruh proses gagal. Jika hanya satu bahan yang rusak, bahan itu dilewati.
export function bacaRespons(json: unknown): HasilSupplier {
  if (typeof json !== "object" || json === null) return gagal("BALASAN_TIDAK_VALID");
  const { diperbarui, data } = json as { diperbarui?: unknown; data?: unknown };

  if (typeof diperbarui !== "string" || !tanggalAsli(diperbarui)) return gagal("BALASAN_TIDAK_VALID");
  if (!Array.isArray(data)) return gagal("BALASAN_TIDAK_VALID");

  const item: ItemSupplier[] = [];
  const dilewati: string[] = [];
  data.forEach((baris: unknown, i: number) => {
    const b = (typeof baris === "object" && baris !== null ? baris : {}) as Record<string, unknown>;
    const nama = typeof b.nama === "string" ? b.nama.trim() : "";
    const satuan = typeof b.satuan_dasar === "string" ? b.satuan_dasar.trim().toLowerCase() : "";
    // Harga bisa berupa angka atau teks angka, tetapi tidak boleh negatif.
    const harga = typeof b.harga_per_satuan === "number" ? b.harga_per_satuan : Number(String(b.harga_per_satuan ?? "").trim() || NaN);

    if (nama === "") return void dilewati.push(`baris ${i + 1}: nama kosong`);
    if (!SATUAN_OK.has(satuan)) return void dilewati.push(`${nama}: satuan tidak dikenal`);
    if (!Number.isFinite(harga) || harga < 0 || harga > MAKS_HARGA) return void dilewati.push(`${nama}: harga tidak valid`);

    item.push({
      kode: typeof b.kode === "string" ? b.kode.trim() : "",
      nama,
      satuanDasar: satuan as SatuanSupplier,
      harga: harga.toFixed(4),
    });
  });
  return { ok: true, diperbarui, item, dilewati };
}

// Membuat alamat lengkap untuk mengambil data harga bahan dari Supplier.
export const susunUrl = (dasar: string): string => dasar.trim().replace(/\/+$/, "") + "/harga-bahan";

export type OpsiSupplier = {
  url?: string; // Alamat Supplier dari .env jika tidak diisi.
  apiKey?: string; // API key Supplier dari .env jika tidak diisi.
  fetchFn?: typeof fetch; // Fetch pengganti untuk keperluan pengujian.
  timeoutMs?: number; // Batas waktu menunggu, bawaan 5 detik.
};

// Mengambil data harga dari Supplier dan selalu mengembalikan hasil berhasil atau gagal.
export async function ambilHargaSupplier(opsi: OpsiSupplier = {}): Promise<HasilSupplier> {
  const url = (opsi.url ?? process.env.SUPPLIER_URL ?? "").trim();
  const apiKey = (opsi.apiKey ?? process.env.SUPPLIER_API_KEY ?? "").trim();
  if (url === "" || apiKey === "") return gagal("KONFIGURASI");

  const kirim = opsi.fetchFn ?? fetch;
  const pengatur = new AbortController();
  // Menghentikan permintaan jika Supplier terlalu lama memberikan jawaban.
  const jam = setTimeout(() => pengatur.abort(), opsi.timeoutMs ?? 5000);

  try {
    const jawaban = await kirim(susunUrl(url), {
      method: "GET",
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      signal: pengatur.signal,
      cache: "no-store", // Mengambil data terbaru, bukan data dari cache.
    });

    if (jawaban.status === 401 || jawaban.status === 403) return gagal("KEY_DITOLAK");
    if (jawaban.status !== 200) return gagal("STATUS_LAIN");

    let json: unknown;
    try {
      json = await jawaban.json();
    } catch {
      return gagal("BALASAN_TIDAK_VALID"); // Jawaban Supplier bukan JSON yang valid.
    }
    return bacaRespons(json);
  } catch {
    // Gagal terhubung, alamat salah, atau waktu menunggu habis.
    return gagal("TIDAK_TERHUBUNG");
  } finally {
    clearTimeout(jam);
  }
}