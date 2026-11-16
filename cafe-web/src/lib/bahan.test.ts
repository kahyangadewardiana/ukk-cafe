import { describe, expect, it } from "vitest";
import { bacaAngkaDesimal, validasiBahan } from "./bahan";

describe("validasiBahan", () => {
  it("menerima data benar dan merapikan nama", () => {
    expect(validasiBahan({ nama: "  Susu UHT  ", satuanDasar: "ml", stokMinimum: "500" })).toEqual({
      ok: true,
      nama: "Susu UHT",
      satuanDasar: "ml",
      stokMinimum: "500",
    });
  });

  it("batas minimum kosong dianggap 0", () => {
    const hasil = validasiBahan({ nama: "Gelas", satuanDasar: "pcs", stokMinimum: "  " });
    expect(hasil).toMatchObject({ ok: true, stokMinimum: "0" });
  });

  it("menolak nama kosong atau hanya spasi", () => {
    const hasil = validasiBahan({ nama: "   ", satuanDasar: "g", stokMinimum: "0" });
    expect(hasil).toMatchObject({ ok: false, errors: { nama: "Nama bahan wajib diisi" } });
  });

  it("menolak satuan selain g, ml, pcs", () => {
    const hasil = validasiBahan({ nama: "Gula", satuanDasar: "kg", stokMinimum: "0" });
    expect(hasil).toMatchObject({ ok: false, errors: { satuanDasar: expect.any(String) } });
  });

  it("menolak batas minimum negatif atau berisi huruf", () => {
    expect(validasiBahan({ nama: "Gula", satuanDasar: "g", stokMinimum: "-5" }).ok).toBe(false);
    expect(validasiBahan({ nama: "Gula", satuanDasar: "g", stokMinimum: "lima" }).ok).toBe(false);
  });

  it("melaporkan semua kesalahan sekaligus", () => {
    const hasil = validasiBahan({ nama: "", satuanDasar: "x", stokMinimum: "abc" });
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(Object.keys(hasil.errors).sort()).toEqual(["nama", "satuanDasar", "stokMinimum"]);
  });
});

describe("bacaAngkaDesimal", () => {
  it("menerima koma dan titik", () => {
    expect(bacaAngkaDesimal("0,5")).toBe("0.5");
    expect(bacaAngkaDesimal("0.5")).toBe("0.5");
    expect(bacaAngkaDesimal("2500")).toBe("2500");
  });

  it("menolak lebih dari 3 angka di belakang koma dan angka terlalu besar", () => {
    expect(bacaAngkaDesimal("1,2345")).toBeNull();
    expect(bacaAngkaDesimal("1000000000")).toBeNull();
  });
});
// Test