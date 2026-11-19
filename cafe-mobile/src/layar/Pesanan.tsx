// FILE INI: layar PESANAN SAYA / STATUS PESANAN (wireframe M11). (Butir 14)
// Menampilkan pesanan yang masih berjalan (Baru, Diproses) dengan tiga langkah, dan Riwayat (Selesai, Dibatalkan).
// Layar ini memuat ulang sendiri tiap 10 detik, supaya perubahan status oleh Kasir muncul tanpa Pelanggan berbuat apa-apa.
// Pelanggan TIDAK bisa membatalkan. Hanya Kasir.

import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import * as api from "../api";
import { formatRupiah, formatTanggalJam } from "../format";
import { KotakPesan, Tombol, WARNA } from "../ui";

const JEDA_MUAT_ULANG_MS = 10000;
const LANGKAH: { status: api.StatusPesanan; judul: string; ket: string }[] = [
  { status: "BARU", judul: "Baru", ket: "Pesanan diterima" },
  { status: "DIPROSES", judul: "Diproses", ket: "Sedang dibuat" },
  { status: "SELESAI", judul: "Selesai", ket: "Siap diantar" },
];
const URUTAN: Record<api.StatusPesanan, number> = { BARU: 0, DIPROSES: 1, SELESAI: 2, DIBATALKAN: -1 };
const LABEL: Record<api.StatusPesanan, string> = { BARU: "Baru", DIPROSES: "Diproses", SELESAI: "Selesai", DIBATALKAN: "Dibatalkan" };

function TigaLangkah({ status }: { status: api.StatusPesanan }) {
  const sekarang = URUTAN[status];
  return (
    <View style={{ marginVertical: 10 }}>
      {LANGKAH.map((l, i) => {
        const tercapai = i <= sekarang;
        return (
          <View key={l.status} style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
            <View
              style={{
                width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: WARNA.hitam,
                backgroundColor: tercapai ? WARNA.hitam : WARNA.putih, marginRight: 12,
              }}
            />
            <View>
              <Text style={{ fontSize: 15, fontWeight: i === sekarang ? "800" : "500", color: tercapai ? WARNA.hitam : WARNA.abuTeks }}>{l.judul}</Text>
              <Text style={{ fontSize: 12, color: WARNA.abuTeks }}>{l.ket}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function Pesanan({
  info,
  onDaftar,
  onStruk,
}: {
  info: string | null;
  onDaftar: (daftar: api.RingkasanPesanan[]) => void; // kabari App supaya tahu masih ada pesanan Baru atau tidak
  onStruk: (id: number) => void;
}) {
  const [daftar, setDaftar] = useState<api.RingkasanPesanan[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const hasil = await api.daftarPesanan();
      setDaftar(hasil);
      setGalat(null);
      onDaftar(hasil);
    } catch (e) {
      setGalat(api.pesanGalat(e));
    }
    setMemuat(false);
  }, [onDaftar]);

  useEffect(() => {
    void muat();
    const pengatur = setInterval(() => void muat(), JEDA_MUAT_ULANG_MS);
    return () => clearInterval(pengatur); // berhenti saat layar ditutup
  }, [muat]);

  const berjalan = (daftar ?? []).filter((p) => p.status === "BARU" || p.status === "DIPROSES");
  const riwayat = (daftar ?? []).filter((p) => p.status === "SELESAI" || p.status === "DIBATALKAN");

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={memuat && daftar !== null} onRefresh={muat} />}
    >
      <Text style={{ fontSize: 22, fontWeight: "800", marginBottom: 12 }}>Pesanan Saya</Text>
      {info ? <KotakPesan jenis="info">{info}</KotakPesan> : null}
      {galat ? <KotakPesan jenis="galat">{galat}</KotakPesan> : null}
      {daftar === null && !galat ? <Text style={{ color: WARNA.abuTeks }}>Memuat pesanan...</Text> : null}
      {daftar !== null && daftar.length === 0 ? <Text style={{ color: WARNA.abuTeks }}>Belum ada pesanan.</Text> : null}

      {berjalan.map((p) => (
        <View key={p.id} style={{ borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 12, padding: 14, marginBottom: 14 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontSize: 18, fontWeight: "800" }}>{p.nomorPesanan}</Text>
            <Text style={{ fontSize: 13, fontWeight: "700" }}>{LABEL[p.status]}</Text>
          </View>
          <Text style={{ fontSize: 12, color: WARNA.abuTeks, marginTop: 2 }}>
            Meja {p.nomorMeja} · {p.metodePembayaran === "TUNAI" ? "Tunai" : "QRIS"} · {formatTanggalJam(p.dibuatPada)}
          </Text>
          <TigaLangkah status={p.status} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
            <Text style={{ fontSize: 14 }}>Total</Text>
            <Text style={{ fontSize: 16, fontWeight: "800" }}>{formatRupiah(p.total)}</Text>
          </View>
          <Tombol judul="Lihat Struk" garis onPress={() => onStruk(p.id)} />
          <Text style={{ fontSize: 12, color: WARNA.abuTeks, textAlign: "center", marginTop: 8 }}>
            Pembatalan hanya dapat dilakukan oleh Kasir
          </Text>
        </View>
      ))}

      {riwayat.length > 0 ? <Text style={{ fontSize: 16, fontWeight: "700", marginTop: 6, marginBottom: 6 }}>Riwayat</Text> : null}
      {riwayat.map((p) => (
        <Pressable
          key={p.id}
          accessibilityRole="button"
          onPress={() => onStruk(p.id)}
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: WARNA.abuGaris }}
        >
          <View>
            <Text style={{ fontSize: 15, fontWeight: "700" }}>{p.nomorPesanan}</Text>
            <Text style={{ fontSize: 12, color: WARNA.abuTeks }}>
              Meja {p.nomorMeja} · {formatRupiah(p.total)}
            </Text>
          </View>
          <Text style={{ fontSize: 13, fontWeight: "700" }}>{LABEL[p.status]}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
