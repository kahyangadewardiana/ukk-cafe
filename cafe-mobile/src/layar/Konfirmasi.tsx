// FILE INI: layar KONFIRMASI PESANAN (wireframe M08 dan M09). (Butir 13)
// Pelanggan memilih nomor meja (1-10) dan metode bayar (Tunai/QRIS, hanya dicatat), melihat ringkasan, lalu "Pesan Sekarang".
// Yang menentukan stok cukup atau tidak adalah SERVER. Kalau ditolak, pesan server ditampilkan:
//   - stok kurang  -> "Pesanan ditolak: stok bahan tidak cukup" + "Kurang: Susu UHT (butuh 450 ml, tersedia 300 ml)" (M09)
//   - masih ada pesanan Baru -> pesan dari server
// Angka ringkasan di sini hanya perkiraan. Angka resmi ada di struk dari server.

import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import * as api from "../api";
import { formatSen } from "../format";
import { hitungBiaya, subtotalSen, type ItemKeranjang } from "../keranjang";
import { Chip, Kepala, KotakPesan, Tombol, TombolTeks, WARNA } from "../ui";

const DAFTAR_MEJA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function Baris({ kiri, kanan, tebal }: { kiri: string; kanan: string; tebal?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
      <Text style={{ fontSize: tebal ? 16 : 14, fontWeight: tebal ? "800" : "400" }}>{kiri}</Text>
      <Text style={{ fontSize: tebal ? 18 : 14, fontWeight: tebal ? "800" : "600" }}>{kanan}</Text>
    </View>
  );
}

export default function Konfirmasi({
  keranjang,
  onHapus,
  onKembali,
  onBerhasil,
  onAdaBaru,
}: {
  keranjang: ItemKeranjang[];
  onHapus: (menuId: number) => void;
  onKembali: () => void;
  onBerhasil: (nomorPesanan: string) => void;
  onAdaBaru: () => void; // server bilang masih ada pesanan Baru
}) {
  const [meja, setMeja] = useState<number | null>(null);
  const [metode, setMetode] = useState<api.Metode | null>(null);
  const [sedang, setSedang] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [kekurangan, setKekurangan] = useState<api.BahanKurang[]>([]);
  const [galatMeja, setGalatMeja] = useState<string | null>(null);
  const [galatMetode, setGalatMetode] = useState<string | null>(null);

  const biaya = hitungBiaya(subtotalSen(keranjang));

  async function pesan() {
    setGalat(null);
    setKekurangan([]);
    const gm = meja === null ? "Pilih nomor meja (1-10)" : null;
    const gb = metode === null ? "Pilih metode bayar (Tunai atau QRIS)" : null;
    setGalatMeja(gm);
    setGalatMetode(gb);
    if (meja === null || metode === null) return;

    setSedang(true);
    try {
      const hasil = await api.buatPesanan({
        nomorMeja: meja,
        metode,
        items: keranjang.map((k) => ({ menuId: k.menuId, jumlah: k.jumlah })),
      });
      onBerhasil(hasil.nomorPesanan);
    } catch (e) {
      if (e instanceof api.ApiError) {
        if (e.kode === "SUDAH_ADA_BARU") onAdaBaru();
        if (e.errors) {
          setGalatMeja(e.errors.nomorMeja ?? null);
          setGalatMetode(e.errors.metode ?? null);
        }
        setGalat(e.errors?.items ?? e.message);
        setKekurangan(e.kekurangan ?? []);
      } else {
        setGalat(api.pesanGalat(e));
      }
      setSedang(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Kepala judul="Konfirmasi Pesanan" onKembali={onKembali} />
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        {galat ? (
          <KotakPesan jenis="galat">
            {galat}
            {kekurangan.map((k) => `\nKurang: ${k.nama} (butuh ${k.dibutuhkan} ${k.satuan}, tersedia ${k.tersedia} ${k.satuan})`).join("")}
          </KotakPesan>
        ) : null}

        <Text style={{ fontSize: 13, fontWeight: "600", marginBottom: 8 }}>Nomor Meja (1-10)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 8, marginBottom: galatMeja ? 4 : 16 }}>
          {DAFTAR_MEJA.map((n) => (
            <Chip key={n} teks={String(n)} aktif={meja === n} onPress={() => setMeja(n)} />
          ))}
        </View>
        {galatMeja ? <Text style={{ color: WARNA.merah, fontSize: 12, marginBottom: 12 }}>{galatMeja}</Text> : null}

        <Text style={{ fontSize: 13, fontWeight: "600", marginBottom: 8 }}>Metode Bayar</Text>
        <View style={{ flexDirection: "row", marginBottom: galatMetode ? 4 : 16 }}>
          <Chip teks="Tunai" aktif={metode === "TUNAI"} onPress={() => setMetode("TUNAI")} />
          <Chip teks="QRIS" aktif={metode === "QRIS"} onPress={() => setMetode("QRIS")} />
        </View>
        {galatMetode ? <Text style={{ color: WARNA.merah, fontSize: 12, marginBottom: 12 }}>{galatMetode}</Text> : null}

        <Text style={{ fontSize: 13, fontWeight: "600", marginBottom: 8 }}>Ringkasan</Text>
        <View style={{ borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 10, padding: 14, marginBottom: 20 }}>
          {keranjang.length === 0 ? <Text style={{ color: WARNA.abuTeks }}>Belum ada menu di pesanan.</Text> : null}
          {keranjang.map((k) => (
            <View key={k.menuId} style={{ marginBottom: 8 }}>
              <Baris kiri={`${k.nama} × ${k.jumlah}`} kanan={formatSen(k.hargaSen * k.jumlah)} />
              <TombolTeks judul="Hapus" onPress={() => onHapus(k.menuId)} />
            </View>
          ))}
          <View style={{ borderTopWidth: 1, borderTopColor: WARNA.hitam, borderStyle: "dashed", marginVertical: 8 }} />
          <Baris kiri="Subtotal" kanan={formatSen(biaya.subtotal)} />
          <Baris kiri="Service 5%" kanan={formatSen(biaya.service)} />
          <Baris kiri="Pajak 10%" kanan={formatSen(biaya.pajak)} />
          <Baris kiri="Total" kanan={formatSen(biaya.total)} tebal />
        </View>

        <Tombol judul="Pesan Sekarang" onPress={pesan} sedang={sedang} mati={keranjang.length === 0} />
      </ScrollView>
    </View>
  );
}
