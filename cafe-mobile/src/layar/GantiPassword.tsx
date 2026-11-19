// FILE INI: layar GANTI PASSWORD (wireframe M14) dan GANTI PASSWORD WAJIB (M15). (Butir 12)
// Layar "wajib" muncul kalau Kasir baru mereset password Pelanggan jadi password sementara.
// Selama belum diganti, server menolak semua pintu lain (403), jadi Pelanggan memang harus lewat sini dulu.

import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import * as api from "../api";
import { Kepala, Kolom, KotakPesan, Tombol, TombolTeks } from "../ui";

export default function GantiPassword({
  wajib,
  onSelesai,
  onKembali,
  onKeluar,
}: {
  wajib: boolean;
  onSelesai: () => void;
  onKembali: () => void; // hanya dipakai pada layar biasa (bukan wajib)
  onKeluar: () => void;
}) {
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [galatBaru, setGalatBaru] = useState<string | null>(null);
  const [galatUlang, setGalatUlang] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sedang, setSedang] = useState(false);

  async function simpan() {
    const gb = baru.length < 8 ? "Password minimal 8 karakter" : null;
    const gu = gb === null && ulang !== baru ? "Konfirmasi password tidak sama" : null;
    setGalatBaru(gb);
    setGalatUlang(gu);
    setGalat(null);
    if (gb || gu) return;

    setSedang(true);
    try {
      await api.gantiPassword(baru);
      onSelesai();
    } catch (e) {
      if (e instanceof api.ApiError && e.errors?.passwordBaru) setGalatBaru(e.errors.passwordBaru);
      else setGalat(api.pesanGalat(e));
      setSedang(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Kepala judul="Ganti Password" onKembali={wajib ? undefined : onKembali} />
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        {wajib ? (
          <KotakPesan jenis="info">Password Anda direset oleh Kasir. Ganti password sementara sebelum melanjutkan.</KotakPesan>
        ) : null}
        {galat ? <KotakPesan jenis="galat">{galat}</KotakPesan> : null}

        <Kolom label="Password baru" value={baru} onChangeText={setBaru} secureTextEntry placeholder="Password baru" bantuan="Minimal 8 karakter" galat={galatBaru} />
        <Kolom label="Konfirmasi password baru" value={ulang} onChangeText={setUlang} secureTextEntry placeholder="Ulangi password baru" galat={galatUlang} />

        <Tombol judul="Simpan Password" onPress={simpan} sedang={sedang} />

        {wajib ? (
          <View style={{ alignItems: "center", marginTop: 16 }}>
            <TombolTeks judul="Keluar" onPress={onKeluar} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
