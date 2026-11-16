import { describe, expect, it } from "vitest";
import { bacaTakaran, validasiResep } from "./resep";

const ada = new Set([1, 2, 3]);

describe("validasiResep", () => {
  it("menolak resep kosong", () => {
    expect(validasiResep([], ada)).toMatchObject({ ok: false, message: "Resep minimal punya 1 bahan" });
  });
  it("menerima resep benar", () => {
    expect(validasiResep([{ bahanId: "1", jumlah: "18" }, { bahanId: "2", jumlah: "150,5" }], ada)).toEqual({
      ok: true,
      baris: [{ bahanId: 1, jumlah: "18" }, { bahanId: 2, jumlah: "150.5" }],
    });
  });
  it("menolak bahan kembar, bahan tak terdaftar, dan takaran 0", () => {
    const h = validasiResep(
      [{ bahanId: "1", jumlah: "5" }, { bahanId: "1", jumlah: "5" }, { bahanId: "99", jumlah: "5" }, { bahanId: "2", jumlah: "0" }],
      ada,
    );
    expect(h.ok).toBe(false);
    if (!h.ok) {
      expect(h.errorsBaris[0]).toEqual({});
      expect(h.errorsBaris[1].bahanId).toBeDefined();
      expect(h.errorsBaris[2].bahanId).toBe("Bahan tidak terdaftar");
      expect(h.errorsBaris[3].jumlah).toBeDefined();
    }
  });
  it("takaran harus > 0", () => {
    expect(bacaTakaran("0")).toBeNull();
    expect(bacaTakaran("0.001")).toBe("0.001");
    expect(bacaTakaran("-2")).toBeNull();
  });
});

