import { describe, expect, it } from "vitest";
import { bacaHarga, validasiMenu } from "./menu";

describe("validasiMenu", () => {
  it("menerima data benar, merapikan nama, kosong jadi null", () => {
    expect(validasiMenu({ nama: "  Latte ", kategori: "", deskripsi: "", hargaJual: "25000" })).toEqual({
      ok: true, nama: "Latte", kategori: null, deskripsi: null, hargaJual: "25000",
    });
  });
  it("menolak nama kosong dan harga kosong", () => {
    const h = validasiMenu({ nama: " ", kategori: "", deskripsi: "", hargaJual: "" });
    expect(h).toMatchObject({ ok: false, errors: { nama: expect.any(String), hargaJual: "Harga jual wajib diisi" } });
  });
  it("menolak harga negatif, huruf, atau 3 angka di belakang koma", () => {
    expect(bacaHarga("-1")).toBeNull();
    expect(bacaHarga("abc")).toBeNull();
    expect(bacaHarga("10.123")).toBeNull();
    expect(bacaHarga("10,5")).toBe("10.5");
    expect(bacaHarga("0")).toBe("0");
  });
});

