// FILE INI: layar MASUK (wireframe M02). Pelanggan login dengan nomor HP + password. (Butir 12)
// Kalau sukses, server memberi tiket (token) dan tanda "wajibGantiPassword" (kalau Kasir baru mereset password).

import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import * as api from "../api";
import { Kolom, KotakPesan, Tombol, TombolTeks, WARNA } from "../ui";
import PengaturanServer from "./PengaturanServer";

export default function Masuk({
  alamat,
  onSimpanAlamat,
  nomorAwal,
  info,
  onBerhasil,
  keDaftar,
}: {
  alamat: string;
  onSimpanAlamat: (a: string) => Promise<void>;
  nomorAwal: string;
  info: string | null;
  onBerhasil: (user: api.Pengguna) => void;
  keDaftar: () => void;
}) {
  const [nomor, setNomor] = useState(nomorAwal);
  const [password, setPassword] = useState("");
  const [sedang, setSedang] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function masuk() {
    if (nomor.trim() === "" || password === "") {
      setGalat("Isi nomor HP dan password");
      return;
    }
    setSedang(true);
    setGalat(null);
    try {
      onBerhasil(await api.masuk(nomor, password)); // layar ini akan hilang, jadi tidak perlu setSedang(false)
    } catch (e) {
      setGalat(api.pesanGalat(e));
      setSedang(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 48 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 26, fontWeight: "800", textAlign: "center" }}>Kedai Kopi Senja</Text>
        <Text style={{ textAlign: "center", color: WARNA.abuTeks, marginTop: 4, marginBottom: 28 }}>Masuk dengan nomor HP</Text>

        {info ? <KotakPesan jenis="info">{info}</KotakPesan> : null}
        {galat ? <KotakPesan jenis="galat">{galat}</KotakPesan> : null}

        <Kolom label="Nomor HP" value={nomor} onChangeText={setNomor} placeholder="081234567890" keyboardType="phone-pad" />
        <Kolom label="Password" value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />

        <Tombol judul="Masuk" onPress={masuk} sedang={sedang} />

        <View style={{ alignItems: "center", marginTop: 16 }}>
          <Text style={{ fontSize: 14 }}>Belum punya akun?</Text>
          <TombolTeks judul="Daftar" onPress={keDaftar} />
          <Text style={{ fontSize: 12, color: WARNA.abuTeks, textAlign: "center", marginTop: 10 }}>
            Lupa password? Minta Kasir mereset password Anda.
          </Text>
        </View>

        <PengaturanServer alamat={alamat} onSimpan={onSimpanAlamat} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
