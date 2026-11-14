import { describe, expect, it } from "vitest";
import { normalisasiNomorHp, validasiNomorHp, validasiPassword } from "./validation";

describe("validasiNomorHp", () => {
  it("menerima nomor 10 digit atau lebih", () => {
    expect(validasiNomorHp("0812345678")).toEqual({ value: "0812345678" });
    expect(validasiNomorHp("081234567890")).toEqual({ value: "081234567890" });
  });

  it("menolak nomor yang berisi huruf", () => {
    expect(validasiNomorHp("08123abc890")).toEqual({ error: "Nomor HP tidak boleh berisi huruf" });
  });

  it("menolak nomor kurang dari 10 digit", () => {
    expect(validasiNomorHp("081234567")).toEqual({ error: "Nomor HP minimal 10 digit" });
  });

  it("menolak nomor kosong dan simbol aneh", () => {
    expect(validasiNomorHp("   ")).toEqual({ error: "Nomor HP wajib diisi" });
    expect(validasiNomorHp("0812*345678")).toEqual({ error: "Nomor HP hanya boleh berisi angka" });
  });

  it("menyamakan penulisan +62 dengan 0 dan membuang spasi atau tanda hubung", () => {
    expect(normalisasiNomorHp("+62 812-3456-7890")).toBe("081234567890");
    expect(validasiNomorHp("+6281234567890")).toEqual({ value: "081234567890" });
  });

  it("menolak nomor lebih dari 15 digit", () => {
    expect(validasiNomorHp("0".repeat(16))).toEqual({ error: "Nomor HP maksimal 15 digit" });
  });
});

describe("validasiPassword", () => {
  it("menolak password kurang dari 8 karakter", () => {
    expect(validasiPassword("abc1234")).toBe("Password minimal 8 karakter");
  });

  it("menerima tepat 8 karakter", () => {
    expect(validasiPassword("abcd1234")).toBeNull();
  });

  it("menolak password lebih dari 72 byte", () => {
    expect(validasiPassword("a".repeat(73))).not.toBeNull();
  });
});
