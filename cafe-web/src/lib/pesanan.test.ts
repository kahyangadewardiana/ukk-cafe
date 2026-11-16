import { describe, expect, it } from "vitest";
import {
  bolehBatal, cariKekurangan, hitungBiaya, hitungKebutuhan, nomorPesananDariId, statusBerikut, validasiIsianPesanan,
} from "./pesanan";

describe("hitungBiaya", () => {
  it("contoh dari soal: 100.000 -> service 5.000 -> pajak 10.500 -> total 115.500", () => {
    const b = hitungBiaya(10000000n); // dalam sen
    expect(b.service).toBe(500000n);
    expect(b.pajak).toBe(1050000n);
    expect(b.total).toBe(11550000n);
  });
  it("pajak dihitung dari subtotal + service (bukan subtotal saja)", () => {
    expect(hitungBiaya(10000000n).pajak === 1000000n).toBe(false); // 10% x 100.000 saja = 10.000, itu SALAH
  });
  it("subtotal 0 -> semua 0", () => {
    expect(hitungBiaya(0n).total).toBe(0n);
  });
  it("membulatkan ke sen terdekat dan total = jumlah ketiganya", () => {
    const b = hitungBiaya(1234567n); // Rp12.345,67
    expect(b.total).toBe(b.subtotal + b.service + b.pajak);
    expect(b.service).toBe(61728n); // 61728.35 -> 61728
  });
});

describe("hitungKebutuhan (gabungan antar item)", () => {
  it("menjumlah bahan yang sama dari beberapa menu x jumlah porsi", () => {
    const k = hitungKebutuhan([
      { jumlah: 2, resep: [{ ingredientId: 2, takaranMili: 150000n }, { ingredientId: 1, takaranMili: 18000n }] }, // Latte x2
      { jumlah: 1, resep: [{ ingredientId: 2, takaranMili: 100000n }] }, // Cappuccino x1
    ]);
    expect(k.get(2)).toBe(400000n); // susu 2x150 + 100 = 400
    expect(k.get(1)).toBe(36000n);
  });
});

describe("cariKekurangan", () => {
  it("stok pas dianggap cukup, kurang sedikit dianggap kurang", () => {
    const kebutuhan = new Map([[1, 400000n], [2, 36000n]]);
    expect(cariKekurangan(kebutuhan, new Map([[1, 400000n], [2, 36000n]]))).toEqual([]);
    expect(cariKekurangan(kebutuhan, new Map([[1, 399999n], [2, 36000n]]))).toEqual([
      { ingredientId: 1, dibutuhkanMili: 400000n, tersediaMili: 399999n },
    ]);
  });
  it("bahan yang tidak ada di stok dianggap 0", () => {
    expect(cariKekurangan(new Map([[9, 1n]]), new Map())).toHaveLength(1);
  });
});

describe("status", () => {
  it("berjenjang, tidak loncat", () => {
    expect(statusBerikut("BARU")).toBe("DIPROSES");
    expect(statusBerikut("DIPROSES")).toBe("SELESAI");
    expect(statusBerikut("SELESAI")).toBeNull();
    expect(statusBerikut("DIBATALKAN")).toBeNull();
  });
  it("batal hanya saat Baru", () => {
    expect(bolehBatal("BARU")).toBe(true);
    expect(bolehBatal("DIPROSES")).toBe(false);
    expect(bolehBatal("SELESAI")).toBe(false);
  });
  it("nomor pesanan", () => {
    expect(nomorPesananDariId(7)).toBe("KS-0007");
    expect(nomorPesananDariId(12345)).toBe("KS-12345");
  });
});

describe("validasiIsianPesanan", () => {
  const ok = { nomorMeja: "4", metode: "TUNAI", items: [{ menuId: "1", jumlah: "2" }] };
  it("menerima isian benar dan menggabung menu kembar", () => {
    expect(validasiIsianPesanan({ ...ok, items: [{ menuId: "1", jumlah: "2" }, { menuId: "1", jumlah: "1" }] })).toEqual({
      ok: true, nomorMeja: 4, metode: "TUNAI", items: [{ menuId: 1, jumlah: 3 }],
    });
  });
  it("menolak meja di luar 1-10", () => {
    for (const m of ["0", "11", "-1", "abc", "1.5", ""]) {
      expect(validasiIsianPesanan({ ...ok, nomorMeja: m }).ok).toBe(false);
    }
    expect(validasiIsianPesanan({ ...ok, nomorMeja: "1" }).ok).toBe(true);
    expect(validasiIsianPesanan({ ...ok, nomorMeja: "10" }).ok).toBe(true);
  });
  it("menolak metode selain Tunai/QRIS", () => {
    expect(validasiIsianPesanan({ ...ok, metode: "KARTU" }).ok).toBe(false);
    expect(validasiIsianPesanan({ ...ok, metode: "QRIS" }).ok).toBe(true);
  });
  it("menolak tanpa item, jumlah 0, atau jumlah pecahan", () => {
    expect(validasiIsianPesanan({ ...ok, items: [] }).ok).toBe(false);
    expect(validasiIsianPesanan({ ...ok, items: [{ menuId: "1", jumlah: "0" }] }).ok).toBe(false);
    expect(validasiIsianPesanan({ ...ok, items: [{ menuId: "1", jumlah: "1.5" }] }).ok).toBe(false);
    expect(validasiIsianPesanan({ ...ok, items: [{ menuId: "x", jumlah: "1" }] }).ok).toBe(false);
  });
});

