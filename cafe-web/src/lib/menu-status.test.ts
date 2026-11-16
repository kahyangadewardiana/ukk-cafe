import { describe, expect, it } from "vitest";
import { hitungStatusMenu } from "./menu-status";

describe("hitungStatusMenu", () => {
  it("nonaktif menang atas semuanya", () => {
    expect(hitungStatusMenu(false, [])).toBe("NONAKTIF");
    expect(hitungStatusMenu(false, [{ jumlahBahan: 1, stokBahan: 100 }])).toBe("NONAKTIF");
  });
  it("tanpa resep = belum ada resep", () => {
    expect(hitungStatusMenu(true, [])).toBe("BELUM_ADA_RESEP");
  });
  it("habis kalau satu bahan saja kurang untuk 1 porsi", () => {
    expect(hitungStatusMenu(true, [{ jumlahBahan: 18, stokBahan: 500 }, { jumlahBahan: 150, stokBahan: 149 }])).toBe("HABIS");
  });
  it("tersedia kalau stok pas untuk 1 porsi", () => {
    expect(hitungStatusMenu(true, [{ jumlahBahan: 18, stokBahan: 18 }])).toBe("TERSEDIA");
  });
});

