import { describe, expect, it } from "vitest";
import {
  bacaCsv, jarakEdit, konversiKeSatuanDasar, prosesBahan, prosesMenu, prosesResep,
} from "./impor";

describe("bacaCsv", () => {
  it("membaca akhir baris Windows (CRLF), BOM, dan nomor baris", () => {
    const r = bacaCsv("﻿kode,nama\r\nA1,Susu\r\n\r\nA2,Gula\r\n");
    expect(r).toEqual([
      { nomor: 2, data: { kode: "A1", nama: "Susu" } },
      { nomor: 4, data: { kode: "A2", nama: "Gula" } },
    ]);
  });
  it("membaca tanda kutip dengan koma di dalamnya", () => {
    expect(bacaCsv('a,b\n"x, y",2')[0].data).toEqual({ a: "x, y", b: "2" });
  });
});

describe("prosesBahan: satuan dinormalkan", () => {
  const csv = bacaCsv(
    [
      "kode,nama_bahan,stok_awal,satuan,harga_per_satuan",
      "B1,Biji kopi arabika,5,kg,180000",
      "B2,Susu UHT,20,liter,18000",
      "B3,Cokelat bubuk,1.5,kg,95000",
      "B4,Sirup karamel,1000,ml,85",
      "B5,Gelas 12 oz,200,pcs,450",
    ].join("\r\n"),
  );
  const { siap, ditolak } = prosesBahan(csv);
  it("kg jadi g, liter jadi ml, stok dikali dan harga dibagi", () => {
    expect(ditolak).toEqual([]);
    expect(siap[0]).toMatchObject({ satuanDasar: "g", stok: "5000.000", harga: "180.0000" });
    expect(siap[1]).toMatchObject({ satuanDasar: "ml", stok: "20000.000", harga: "18.0000" });
    expect(siap[2]).toMatchObject({ satuanDasar: "g", stok: "1500.000", harga: "95.0000" });
  });
  it("g, ml, pcs tidak berubah", () => {
    expect(siap[3]).toMatchObject({ satuanDasar: "ml", stok: "1000.000", harga: "85.0000" });
    expect(siap[4]).toMatchObject({ satuanDasar: "pcs", stok: "200.000", harga: "450.0000" });
  });
});

describe("prosesBahan: baris rusak dilewati dan dilaporkan", () => {
  it("menolak nama kembar (beda huruf/spasi), satuan aneh, angka salah, minus", () => {
    const { siap, ditolak } = prosesBahan(
      bacaCsv(
        [
          "kode,nama_bahan,stok_awal,satuan,harga_per_satuan",
          "B1,Susu UHT,20,liter,18000",
          "B2,  susu   uht ,5,liter,18000",
          "B3,Gula,5,karung,16000",
          "B4,Teh,abc,pcs,800",
          "B5,Kopi,-3,kg,100",
          "B6,,5,kg,100",
          "B7,Es batu,10,kg,4000",
        ].join("\n"),
      ),
    );
    expect(siap.map((b) => b.nama)).toEqual(["Susu UHT", "Es batu"]);
    expect(ditolak.map((d) => d.baris)).toEqual([3, 4, 5, 6, 7]);
  });
});

describe("prosesMenu", () => {
  it("menerima menu benar dan menolak kode/nama ganda serta harga salah", () => {
    const { siap, ditolak } = prosesMenu(
      bacaCsv("kode,nama_menu,kategori,harga_jual\nM1,Latte,Minuman,28000\nM1,Mocha,Minuman,32000\nM2,latte,Minuman,1\nM3,Teh,Minuman,x\nM4,Roti,,15000"),
    );
    expect(siap.map((m) => m.kode)).toEqual(["M1", "M4"]);
    expect(siap[1].kategori).toBeNull();
    expect(ditolak).toHaveLength(3);
  });
});

describe("prosesResep: salah ketik dicocokkan, tak dikenal tidak diimpor", () => {
  const bahan = prosesBahan(
    bacaCsv(
      [
        "kode,nama_bahan,stok_awal,satuan,harga_per_satuan",
        "B1,Biji kopi arabika,5,kg,180000",
        "B2,Susu UHT,20,liter,18000",
        "B3,Gelas 12 oz,200,pcs,450",
        "B4,Gelas 16 oz,200,pcs,550",
        "B5,Es batu,10,kg,4000",
      ].join("\n"),
    ),
  ).siap;
  const menu = new Set(["M1", "M2"]);

  it("'arabica' dicocokkan ke 'Biji kopi arabika'", () => {
    const h = prosesResep(bacaCsv("kode_menu,nama_bahan,takaran,satuan\nM1,Biji kopi arabica,18,g"), menu, bahan);
    expect(h.siap).toEqual([{ kodeMenu: "M1", namaBahan: "Biji kopi arabika", jumlah: "18.000" }]);
    expect(h.dicocokkan).toEqual([{ baris: 2, dari: "Biji kopi arabica", ke: "Biji kopi arabika" }]);
  });
  it("huruf besar/kecil dan spasi tidak masalah", () => {
    const h = prosesResep(bacaCsv("kode_menu,nama_bahan,takaran,satuan\nM1,  SUSU   uht ,150,ml"), menu, bahan);
    expect(h.siap).toHaveLength(1);
    expect(h.dicocokkan).toEqual([]); // persis, bukan tebakan
  });
  it("bahan tak terdaftar ditolak (tidak diimpor)", () => {
    const h = prosesResep(bacaCsv("kode_menu,nama_bahan,takaran,satuan\nM1,Susu oat,50,ml\nM2,Sirup vanila,10,ml"), menu, bahan);
    expect(h.siap).toEqual([]);
    expect(h.ditolak).toHaveLength(2);
  });
  it("tidak menebak yang ambigu atau yang angkanya beda (gelas 14 oz)", () => {
    const h = prosesResep(bacaCsv("kode_menu,nama_bahan,takaran,satuan\nM1,Gelas 14 oz,1,pcs"), menu, bahan);
    expect(h.siap).toEqual([]);
    expect(h.ditolak).toHaveLength(1);
  });
  it("menu tidak ada, satuan tidak cocok, takaran 0, dan bahan kembar ditolak", () => {
    const h = prosesResep(
      bacaCsv("kode_menu,nama_bahan,takaran,satuan\nM9,Susu UHT,1,ml\nM1,Susu UHT,1,g\nM1,Susu UHT,0,ml\nM1,Susu UHT,10,ml\nM1,Susu UHT,20,ml"),
      menu,
      bahan,
    );
    expect(h.siap).toHaveLength(1);
    expect(h.ditolak).toHaveLength(4);
  });
  it("takaran dalam kg dikonversi ke g", () => {
    const h = prosesResep(bacaCsv("kode_menu,nama_bahan,takaran,satuan\nM1,Es batu,0.1,kg"), menu, bahan);
    expect(h.siap[0].jumlah).toBe("100.000");
  });
});

describe("jarakEdit dan seeder demo", () => {
  it("jarak edit", () => {
    expect(jarakEdit("arabica", "arabika")).toBe(1);
    expect(jarakEdit("susu oat", "susu uht")).toBe(2);
    expect(jarakEdit("ab", "ba")).toBe(1); // tukar huruf
  });
  it("0,3 liter jadi 300 ml", () => {
    expect(konversiKeSatuanDasar("0.3", "liter", "ml")).toBe("300.000");
    expect(konversiKeSatuanDasar("0.3", "liter", "g")).toBeNull(); // tidak sejenis
    expect(konversiKeSatuanDasar("abc", "liter", "ml")).toBeNull();
  });
});
