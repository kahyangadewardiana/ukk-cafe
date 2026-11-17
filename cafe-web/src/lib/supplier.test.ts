import { describe, expect, it } from "vitest";
import { ambilHargaSupplier, bacaRespons, susunUrl } from "./supplier";

// Contoh persis dari dokumen layanan (dipotong).
const CONTOH = {
  diperbarui: "2026-11-01",
  data: [
    { kode: "BHN-001", nama: "Biji kopi arabika", satuan_dasar: "g", harga_per_satuan: 185.4 },
    { kode: "BHN-003", nama: "Susu UHT", satuan_dasar: "ml", harga_per_satuan: 18.54 },
    { kode: "BHN-010", nama: "Lemon", satuan_dasar: "pcs", harga_per_satuan: 3000.0 },
  ],
};

// Fetch tiruan: mengembalikan jawaban yang kita tentukan.
const jawab = (status: number, isi: unknown) => (async () => ({ status, json: async () => isi })) as unknown as typeof fetch;

describe("bacaRespons", () => {
  it("membaca contoh dari dokumen", () => {
    const h = bacaRespons(CONTOH);
    expect(h.ok).toBe(true);
    if (h.ok) {
      expect(h.diperbarui).toBe("2026-11-01");
      expect(h.item).toHaveLength(3);
      expect(h.item[0]).toEqual({ kode: "BHN-001", nama: "Biji kopi arabika", satuanDasar: "g", harga: "185.4000" });
      expect(h.item[1].harga).toBe("18.5400");
      expect(h.item[2].harga).toBe("3000.0000");
    }
  });
  it("satu bahan rusak dilewati, yang lain tetap dipakai", () => {
    const h = bacaRespons({
      diperbarui: "2026-11-01",
      data: [
        { nama: "Susu UHT", satuan_dasar: "ml", harga_per_satuan: 18 },
        { nama: "", satuan_dasar: "g", harga_per_satuan: 1 },
        { nama: "Gula", satuan_dasar: "karung", harga_per_satuan: 1 },
        { nama: "Teh", satuan_dasar: "pcs", harga_per_satuan: -5 },
        { nama: "Kopi", satuan_dasar: "g", harga_per_satuan: "abc" },
        null,
      ],
    });
    expect(h.ok).toBe(true);
    if (h.ok) {
      expect(h.item).toHaveLength(1);
      expect(h.dilewati).toHaveLength(5);
    }
  });
  it("gagal total kalau bagian atas rusak", () => {
    for (const rusak of [null, "teks", 5, {}, { diperbarui: "2026-02-30", data: [] }, { diperbarui: "2026-11-01" }, { diperbarui: "2026-11-01", data: "x" }]) {
      expect(bacaRespons(rusak)).toMatchObject({ ok: false, jenis: "BALASAN_TIDAK_VALID" });
    }
  });
});

describe("susunUrl", () => {
  it("menambah /harga-bahan dan merapikan garis miring", () => {
    expect(susunUrl("https://x.id/kafe")).toBe("https://x.id/kafe/harga-bahan");
    expect(susunUrl(" https://x.id/kafe/ ")).toBe("https://x.id/kafe/harga-bahan");
  });
});

describe("ambilHargaSupplier: tidak pernah crash", () => {
  const dasar = { url: "https://x.id/kafe", apiKey: "kunci-uji" };

  it("berhasil (200)", async () => {
    const h = await ambilHargaSupplier({ ...dasar, fetchFn: jawab(200, CONTOH) });
    expect(h.ok).toBe(true);
  });
  it("mengirim header X-API-Key dan alamat yang benar", async () => {
    let alamat = "";
    let kunci = "";
    const tiruan = (async (u: string, o: { headers: Record<string, string> }) => {
      alamat = u;
      kunci = o.headers["X-API-Key"];
      return { status: 200, json: async () => CONTOH };
    }) as unknown as typeof fetch;
    await ambilHargaSupplier({ ...dasar, fetchFn: tiruan });
    expect(alamat).toBe("https://x.id/kafe/harga-bahan");
    expect(kunci).toBe("kunci-uji");
  });
  it("API key salah (401) -> gagal KEY_DITOLAK", async () => {
    expect(await ambilHargaSupplier({ ...dasar, fetchFn: jawab(401, { error: "API key tidak valid" }) })).toMatchObject({ ok: false, jenis: "KEY_DITOLAK" });
  });
  it("status lain (500) -> gagal STATUS_LAIN", async () => {
    expect(await ambilHargaSupplier({ ...dasar, fetchFn: jawab(500, {}) })).toMatchObject({ ok: false, jenis: "STATUS_LAIN" });
  });
  it("tidak terhubung (fetch melempar error) -> gagal TIDAK_TERHUBUNG", async () => {
    const mati = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    expect(await ambilHargaSupplier({ ...dasar, fetchFn: mati })).toMatchObject({ ok: false, jenis: "TIDAK_TERHUBUNG" });
  });
  it("waktu habis (timeout) -> gagal TIDAK_TERHUBUNG", async () => {
    const lambat = ((_u: string, o: { signal: AbortSignal }) =>
      new Promise((_selesai, tolak) => o.signal.addEventListener("abort", () => tolak(new Error("abort"))))) as unknown as typeof fetch;
    expect(await ambilHargaSupplier({ ...dasar, fetchFn: lambat, timeoutMs: 30 })).toMatchObject({ ok: false, jenis: "TIDAK_TERHUBUNG" });
  });
  it("jawaban 200 tapi bukan JSON -> gagal BALASAN_TIDAK_VALID", async () => {
    const rusak = (async () => ({
      status: 200,
      json: async () => {
        throw new SyntaxError("bukan json");
      },
    })) as unknown as typeof fetch;
    expect(await ambilHargaSupplier({ ...dasar, fetchFn: rusak })).toMatchObject({ ok: false, jenis: "BALASAN_TIDAK_VALID" });
  });
  it("alamat atau API key kosong -> gagal KONFIGURASI (tanpa memanggil jaringan)", async () => {
    expect(await ambilHargaSupplier({ url: "", apiKey: "x" })).toMatchObject({ ok: false, jenis: "KONFIGURASI" });
    expect(await ambilHargaSupplier({ url: "https://x.id", apiKey: "" })).toMatchObject({ ok: false, jenis: "KONFIGURASI" });
  });
});
