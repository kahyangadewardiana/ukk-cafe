// FILE INI: layar DAFTAR AKUN (wireframe M01). Pelanggan mendaftar sendiri. (Butir 12)
// Aturan soal: nomor HP tidak boleh berisi huruf dan minimal 10 digit; password minimal 8 karakter;
// satu nomor HP hanya untuk satu akun. Aturan sama diperiksa ULANG oleh server (APK bisa saja dilewati orang).

import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import * as api from "../api";
import { Kolom, KotakPesan, Tombol, TombolTeks, WARNA } from "../ui";
import PengaturanServer from "./PengaturanServer";

// Pemeriksaan cepat di HP supaya Pelanggan tidak perlu menunggu server. Pesannya sama dengan server.
export function periksaNomorHp(mentah: string): string | null {
  let s = mentah.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("+62")) s = "0" + s.slice(3);
  if (s === "") return "Nomor HP wajib diisi";
  if (/[A-Za-z]/.test(s)) return "Nomor HP tidak boleh berisi huruf";
  if (!/^\d+$/.test(s)) return "Nomor HP hanya boleh berisi angka";
  if (s.length < 10) return "Nomor HP minimal 10 digit";
  if (s.length > 15) return "Nomor HP maksimal 15 digit";
  return null;
}
export const periksaPassword = (p: string): string | null => (p.length < 8 ? "Password minimal 8 karakter" : null);

export default function Daftar({
  alamat,
  onSimpanAlamat,
  onBerhasil,
  keMasuk,
}: {
  alamat: string;
  onSimpanAlamat: (a: string) => Promise<void>;
  onBerhasil: (nomor: string) => void; // setelah daftar, kembali ke layar Masuk dengan nomor terisi
  keMasuk: () => void;
}) {
  const [nomor, setNomor] = useState("");
  const [password, setPassword] = useState("");
  const [galatNomor, setGalatNomor] = useState<string | null>(null);
  const [galatPassword, setGalatPassword] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sedang, setSedang] = useState(false);

  async function daftar() {
    const gn = periksaNomorHp(nomor);
    const gp = periksaPassword(password);
    setGalatNomor(gn);
    setGalatPassword(gp);
    setGalat(null);
    if (gn || gp) return;

    setSedang(true);
    try {
      await api.daftar(nomor, password);
      onBerhasil(nomor.trim());
    } catch (e) {
      if (e instanceof api.ApiError && e.errors) {
        setGalatNomor(e.errors.nomorTelepon ?? null);
        setGalatPassword(e.errors.password ?? null);
      } else {
        setGalat(api.pesanGalat(e));
      }
      setSedang(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 48 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: "800" }}>Daftar Akun</Text>
        <Text style={{ color: WARNA.abuTeks, marginTop: 4, marginBottom: 24 }}>Daftar dengan nomor HP dan password.</Text>

        {galat ? <KotakPesan jenis="galat">{galat}</KotakPesan> : null}

        <Kolom label="Nomor HP" value={nomor} onChangeText={setNomor} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" bantuan="Minimal 10 digit, tanpa huruf" galat={galatNomor} />
        <Kolom label="Password" value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry bantuan="Minimal 8 karakter" galat={galatPassword} />

        <Tombol judul="Daftar" onPress={daftar} sedang={sedang} />

        <View style={{ alignItems: "center", marginTop: 16 }}>
          <Text style={{ fontSize: 14 }}>Sudah punya akun?</Text>
          <TombolTeks judul="Masuk" onPress={keMasuk} />
        </View>

        <PengaturanServer alamat={alamat} onSimpan={onSimpanAlamat} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
