import { describe, expect, it } from "vitest";
import { cocokKata } from "./cari";

describe("cocokKata", () => {
  it("kata kosong atau hanya spasi = semua cocok", () => {
    expect(cocokKata("Susu UHT", "")).toBe(true);
    expect(cocokKata("Susu UHT", "   ")).toBe(true);
  });
  it("tidak peduli huruf besar/kecil", () => {
    expect(cocokKata("Biji kopi arabika", "ARABIKA")).toBe(true);
  });
  it("spasi di awal dan akhir kata dibuang", () => {
    expect(cocokKata("Biji kopi arabika", "  kopi ")).toBe(true);
  });
  it("potongan di tengah nama juga cocok", () => {
    expect(cocokKata("Es kopi susu", "kopi")).toBe(true);
  });
  it("kata yang tidak ada tidak cocok", () => {
    expect(cocokKata("Susu UHT", "teh")).toBe(false);
  });
});
