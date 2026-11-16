import { describe, expect, it } from "vitest";
import { tanggalAsli, validasiStokMasuk } from "./stok-masuk";

const ada = new Set([7]);
const HARI_INI = "2026-11-10";

describe("validasiStokMasuk", () => {
  it("menerima data benar (tanggal hari ini boleh)", () => {
    expect(validasiStokMasuk({ bahanId: "7", jumlah: "1000", tanggal: "2026-11-10" }, ada, HARI_INI)).toEqual({
      ok: true, bahanId: 7, jumlah: "1000", tanggal: "2026-11-10",
    });
  });
  it("menolak jumlah 0 atau negatif", () => {
    expect(validasiStokMasuk({ bahanId: "7", jumlah: "0", tanggal: HARI_INI }, ada, HARI_INI).ok).toBe(false);
    expect(validasiStokMasuk({ bahanId: "7", jumlah: "-5", tanggal: HARI_INI }, ada, HARI_INI).ok).toBe(false);
  });
  it("menolak tanggal masa depan dan tanggal ngawur", () => {
    expect(validasiStokMasuk({ bahanId: "7", jumlah: "1", tanggal: "2026-11-11" }, ada, HARI_INI).ok).toBe(false);
    expect(tanggalAsli("2026-02-30")).toBe(false);
    expect(tanggalAsli("2026-02-28")).toBe(true);
  });
  it("menolak bahan tak terdaftar", () => {
    expect(validasiStokMasuk({ bahanId: "8", jumlah: "1", tanggal: HARI_INI }, ada, HARI_INI).ok).toBe(false);
  });
});

