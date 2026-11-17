import { describe, expect, it } from "vitest";
import { awalBulan, bacaRentang, hariBerikut } from "./laporan";

describe("tanggal bantu", () => {
  it("awal bulan dan hari berikut", () => {
    expect(awalBulan("2026-11-17")).toBe("2026-11-01");
    expect(hariBerikut("2026-11-30")).toBe("2026-12-01");
    expect(hariBerikut("2026-12-31")).toBe("2027-01-01");
    expect(hariBerikut("2028-02-28")).toBe("2028-02-29"); // tahun kabisat
  });
});

describe("bacaRentang", () => {
  it("kosong -> bawaan tanggal 1 bulan ini sampai hari ini", () => {
    const h = bacaRentang(undefined, undefined, "2026-11-17");
    expect(h.ok).toBe(true);
    expect(h.rentang.dari).toBe("2026-11-01");
    expect(h.rentang.sampai).toBe("2026-11-17");
  });
  it("batas memakai jam WIB dan tanggal akhir ikut dihitung", () => {
    const h = bacaRentang("2026-11-01", "2026-11-10", "2026-11-17");
    expect(h.ok).toBe(true);
    expect(h.rentang.awal.toISOString()).toBe("2026-10-31T17:00:00.000Z"); // 1 Nov 00:00 WIB
    expect(h.rentang.akhir.toISOString()).toBe("2026-11-10T17:00:00.000Z"); // 11 Nov 00:00 WIB (tidak termasuk)
  });
  it("satu hari saja boleh (dari = sampai)", () => {
    expect(bacaRentang("2026-11-05", "2026-11-05", "2026-11-17").ok).toBe(true);
  });
  it("menolak dari setelah sampai, tanggal ngawur, dan salah satu kosong", () => {
    expect(bacaRentang("2026-11-10", "2026-11-01", "2026-11-17").ok).toBe(false);
    expect(bacaRentang("2026-02-30", "2026-03-01", "2026-11-17").ok).toBe(false);
    expect(bacaRentang("2026-11-01", "", "2026-11-17").ok).toBe(false);
  });
  it("saat salah tetap memberi periode bawaan", () => {
    const h = bacaRentang("abc", "def", "2026-11-17");
    expect(h.ok).toBe(false);
    expect(h.rentang.dari).toBe("2026-11-01");
  });
});
