import { describe, expect, it } from "vitest";
import { hitungHpp, hitungMargin, type Desimal } from "./hpp";

// Desimal tiruan khusus tes: pakai bilangan bulat "sen" supaya tidak meleset.
class D implements Desimal<D> {
  v: number;
  constructor(v: number) {
    this.v = v;
  }
  mul(x: D | number | string) { return new D(this.v * Number(x instanceof D ? x.v : x)); }
  plus(x: D | number | string) { return new D(this.v + Number(x instanceof D ? x.v : x)); }
  minus(x: D | number | string) { return new D(this.v - Number(x instanceof D ? x.v : x)); }
}

describe("hitungHpp", () => {
  it("menjumlah takaran x harga", () => {
    const hpp = hitungHpp([
      { jumlahBahan: new D(18), hargaPerSatuanDasar: new D(100), punyaHarga: true },
      { jumlahBahan: new D(150), hargaPerSatuanDasar: new D(20), punyaHarga: true },
    ]);
    expect(hpp?.v).toBe(4800);
    expect(hitungMargin(new D(25000), hpp)?.v).toBe(20200);
  });
  it("null kalau tanpa resep atau ada bahan tanpa harga", () => {
    expect(hitungHpp<D>([])).toBeNull();
    expect(hitungHpp([{ jumlahBahan: new D(1), hargaPerSatuanDasar: new D(0), punyaHarga: false }])).toBeNull();
    expect(hitungMargin(new D(100), null)).toBeNull();
  });
});

