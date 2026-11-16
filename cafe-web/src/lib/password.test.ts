import { describe, expect, it } from "vitest";
import { buatPasswordSementara, PANJANG_PASSWORD_SEMENTARA } from "./password";
import { validasiPassword } from "./validation";

describe("buatPasswordSementara", () => {
  it("panjangnya 8 dan lolos aturan password soal", () => {
    for (let i = 0; i < 200; i++) {
      const p = buatPasswordSementara();
      expect(p).toHaveLength(PANJANG_PASSWORD_SEMENTARA);
      expect(validasiPassword(p)).toBeNull();
    }
  });

  it("tidak memakai huruf yang mirip (0 O 1 l I)", () => {
    for (let i = 0; i < 200; i++) {
      expect(buatPasswordSementara()).not.toMatch(/[0O1lI]/);
    }
  });

  it("hasilnya berbeda-beda", () => {
    const kumpulan = new Set(Array.from({ length: 50 }, () => buatPasswordSementara()));
    expect(kumpulan.size).toBeGreaterThan(40);
  });
});
//