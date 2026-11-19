// FILE INI: layar DETAIL MENU (wireframe M04, M05, M06, M07).
//   M04 Tersedia            : bisa atur jumlah, tombol "Tambah ke Pesanan" aktif
//   M05 Habis / M06 Nonaktif: tombol mati + keterangan
//   M07 Masih ada pesanan Baru: tombol mati + keterangan
// Soal tidak menyebut deskripsi menu, jadi tidak ada deskripsi di sini (tidak ada datanya di server).
// Jumlah yang dipilih MENGGANTI jumlah menu itu di keranjang.

import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { MenuApi } from "../api";
import { formatRupiah } from "../format";
import { JUMLAH_MAKS } from "../keranjang";
import { Kepala, KotakGambar, KotakPesan, LabelStatus, Tombol, WARNA } from "../ui";

function Langkah({ teks, onPress, mati }: { teks: string; onPress: () => void; mati: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={teks === "−" ? "Kurangi" : "Tambah"}
      onPress={onPress}
      disabled={mati}
      style={{ width: 44, height: 44, borderWidth: 1, borderColor: mati ? WARNA.abuGaris : WARNA.hitam, borderRadius: 10, alignItems: "center", justifyContent: "center" }}
    >
      <Text style={{ fontSize: 22, color: mati ? WARNA.abuGaris : WARNA.hitam }}>{teks}</Text>
    </Pressable>
  );
}

export default function Detail({
  menu,
  jumlahAwal,
  adaBaru,
  onTambah,
  onKembali,
}: {
  menu: MenuApi;
  jumlahAwal: number; // jumlah menu ini yang sudah ada di keranjang (0 kalau belum)
  adaBaru: boolean;
  onTambah: (jumlah: number) => void;
  onKembali: () => void;
}) {
  const [jumlah, setJumlah] = useState(Math.max(jumlahAwal, 1));
  const bisaDipesan = menu.status === "TERSEDIA" && !adaBaru;

  const alasan =
    menu.status === "HABIS"
      ? "Menu ini sedang habis dan tidak dapat dipesan."
      : menu.status === "NONAKTIF"
        ? "Menu ini nonaktif dan tidak dapat dipesan."
        : menu.status === "BELUM_ADA_RESEP"
          ? "Menu ini belum bisa dipesan."
          : null;

  return (
    <View style={{ flex: 1 }}>
      <Kepala judul="Detail Menu" onKembali={onKembali} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <KotakGambar tinggi={190} />
        <View style={{ marginTop: 14, marginBottom: 6 }}>
          <LabelStatus status={menu.status} />
        </View>
        <Text style={{ fontSize: 24, fontWeight: "800" }}>{menu.nama}</Text>
        <Text style={{ fontSize: 14, color: WARNA.abuTeks, marginTop: 2 }}>{menu.kategori ?? "Lainnya"}</Text>
        <Text style={{ fontSize: 20, fontWeight: "700", marginTop: 8, marginBottom: 20 }}>{formatRupiah(menu.harga)}</Text>

        {alasan ? <KotakPesan jenis="info">{alasan}</KotakPesan> : null}
        {adaBaru && menu.status === "TERSEDIA" ? (
          <KotakPesan jenis="info">
            Anda masih punya pesanan berstatus Baru. Pesanan baru bisa dibuat setelah itu diproses.
          </KotakPesan>
        ) : null}

        <Text style={{ fontSize: 13, fontWeight: "600", marginBottom: 8 }}>Jumlah</Text>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 24 }}>
          <Langkah teks="−" onPress={() => setJumlah((j) => Math.max(1, j - 1))} mati={!bisaDipesan || jumlah <= 1} />
          <Text style={{ width: 56, textAlign: "center", fontSize: 20, fontWeight: "700" }}>{jumlah}</Text>
          <Langkah teks="+" onPress={() => setJumlah((j) => Math.min(JUMLAH_MAKS, j + 1))} mati={!bisaDipesan || jumlah >= JUMLAH_MAKS} />
        </View>

        <Tombol judul="Tambah ke Pesanan" onPress={() => onTambah(jumlah)} mati={!bisaDipesan} />
      </ScrollView>
    </View>
  );
}
