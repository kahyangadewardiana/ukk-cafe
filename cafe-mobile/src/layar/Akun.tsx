// FILE INI: layar AKUN (wireframe M13). Nomor HP, peran, tombol Ganti Password, dan Keluar (logout).

import React from "react";
import { Text, View } from "react-native";
import { KotakPesan, Tombol, WARNA } from "../ui";

export default function Akun({
  nomorTelepon,
  info,
  onGantiPassword,
  onKeluar,
}: {
  nomorTelepon: string;
  info: string | null;
  onGantiPassword: () => void;
  onKeluar: () => void;
}) {
  return (
    <View style={{ padding: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: "800", marginBottom: 16 }}>Akun</Text>
      {info ? <KotakPesan jenis="info">{info}</KotakPesan> : null}
      <View style={{ borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 12, padding: 16, marginBottom: 20 }}>
        <Text style={{ fontSize: 18, fontWeight: "700" }}>{nomorTelepon}</Text>
        <Text style={{ fontSize: 13, color: WARNA.abuTeks, marginTop: 2 }}>Pelanggan</Text>
      </View>
      <Tombol judul="Ganti Password" garis onPress={onGantiPassword} gaya={{ marginBottom: 12 }} />
      <Tombol judul="Keluar" onPress={onKeluar} />
    </View>
  );
}
