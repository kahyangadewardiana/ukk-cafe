// FILE INI: layar STRUK PESANAN (wireframe M12). (Butir 14)
// Semua angka datang dari SERVER, dibaca dari pesanan yang tersimpan (harga saat pesanan dibuat).
// Jadi struk lama tidak berubah walau Manajer mengubah harga menu. HP tidak menghitung apa-apa di sini.
// Pesanan milik orang lain tidak bisa dibuka: server menjawab 404, dan di sini muncul pesan "tidak ditemukan".

import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import * as api from "../api";
import { formatRupiah, formatTanggalJam } from "../format";
import { Kepala, KotakPesan, Tombol, WARNA } from "../ui";

function Baris({ kiri, kanan, tebal }: { kiri: string; kanan: string; tebal?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 6 }}>
      <Text style={{ fontSize: tebal ? 16 : 14, fontWeight: tebal ? "800" : "400", color: tebal ? WARNA.hitam : "#444" }}>{kiri}</Text>
      <Text style={{ fontSize: tebal ? 18 : 14, fontWeight: tebal ? "800" : "600" }}>{kanan}</Text>
    </View>
  );
}

export default function Struk({ id, onKembali }: { id: number; onKembali: () => void }) {
  const [p, setP] = useState<api.DetailPesanan | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let batal = false; // kalau layar ditutup sebelum jawaban datang, abaikan jawabannya
    api
      .detailPesanan(id)
      .then((d) => !batal && setP(d))
      .catch((e) => !batal && setGalat(api.pesanGalat(e)));
    return () => {
      batal = true;
    };
  }, [id]);

  return (
    <View style={{ flex: 1 }}>
      <Kepala judul="Struk Pesanan" onKembali={onKembali} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {galat ? <KotakPesan jenis="galat">{galat}</KotakPesan> : null}
        {!p && !galat ? <Text style={{ color: WARNA.abuTeks }}>Memuat struk...</Text> : null}
        {p ? (
          <View style={{ borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 12, padding: 18, backgroundColor: WARNA.putih }}>
            <Text style={{ textAlign: "center", fontSize: 18, fontWeight: "800" }}>Kedai Kopi Senja</Text>
            <Text style={{ textAlign: "center", fontSize: 12, color: WARNA.abuTeks, marginBottom: 14 }}>Struk Pesanan</Text>

            <Baris kiri="No. Pesanan" kanan={p.nomorPesanan} />
            <Baris kiri="Tanggal" kanan={formatTanggalJam(p.dibuatPada)} />
            <Baris kiri="Meja" kanan={String(p.nomorMeja)} />
            <Baris kiri="Metode bayar" kanan={p.metodePembayaran === "TUNAI" ? "Tunai" : "QRIS"} />
            <Baris kiri="Status" kanan={{ BARU: "Baru", DIPROSES: "Diproses", SELESAI: "Selesai", DIBATALKAN: "Dibatalkan" }[p.status]} />

            <View style={{ borderTopWidth: 1, borderTopColor: WARNA.hitam, borderStyle: "dashed", marginVertical: 12 }} />

            {p.struk.items.map((i, n) => (
              <View key={n} style={{ marginBottom: 8 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 14, fontWeight: "600" }}>{i.nama}</Text>
                  <Text style={{ fontSize: 14, fontWeight: "600" }}>{formatRupiah(i.subtotalItem)}</Text>
                </View>
                <Text style={{ fontSize: 12, color: WARNA.abuTeks }}>
                  {i.jumlah} × {formatRupiah(i.hargaSatuan)}
                </Text>
              </View>
            ))}

            <View style={{ borderTopWidth: 1, borderTopColor: WARNA.hitam, borderStyle: "dashed", marginVertical: 12 }} />

            <Baris kiri="Subtotal" kanan={formatRupiah(p.struk.subtotal)} />
            <Baris kiri="Service 5%" kanan={formatRupiah(p.struk.biayaLayanan)} />
            <Baris kiri="Pajak 10%" kanan={formatRupiah(p.struk.pajak)} />
            <Baris kiri="Total" kanan={formatRupiah(p.struk.total)} tebal />
          </View>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <Tombol judul="Kembali ke Pesanan Saya" garis onPress={onKembali} />
        </View>
      </ScrollView>
    </View>
  );
}
