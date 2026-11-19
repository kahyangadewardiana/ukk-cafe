// FILE INI: kotak kecil "Atur alamat server", ada di layar Masuk dan Daftar.
// Gunanya: kalau alamat komputer (IP) berubah, Pelanggan/penguji cukup mengetik alamat baru di sini.
// APK tidak perlu dibuat ulang. Alamat disimpan di HP.

import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { ujiKoneksi } from "../api";
import { Tombol, TombolTeks, WARNA } from "../ui";

// Rapikan ketikan: buang spasi dan garis miring di belakang. Harus diawali http:// atau https://
export function rapikanAlamat(teks: string): string | null {
  const a = teks.trim().replace(/\/+$/, "");
  return /^https?:\/\/[^\s/]+(:\d+)?(\/\S*)?$/i.test(a) ? a : null;
}

export default function PengaturanServer({ alamat, onSimpan }: { alamat: string; onSimpan: (a: string) => Promise<void> }) {
  const [terbuka, setTerbuka] = useState(false);
  const [teks, setTeks] = useState(alamat);
  const [hasil, setHasil] = useState<string | null>(null);
  const [sedang, setSedang] = useState(false);

  if (!terbuka) {
    return (
      <View style={{ marginTop: 18, alignItems: "center" }}>
        <Text style={{ fontSize: 12, color: WARNA.abuTeks, marginBottom: 2 }}>Server: {alamat}</Text>
        <TombolTeks judul="Atur alamat server" onPress={() => setTerbuka(true)} />
      </View>
    );
  }

  async function uji() {
    const a = rapikanAlamat(teks);
    if (!a) return setHasil("Alamat harus diawali http:// atau https://, contoh http://192.168.1.10:3000");
    setSedang(true);
    setHasil(await ujiKoneksi(a));
    setSedang(false);
  }

  async function simpan() {
    const a = rapikanAlamat(teks);
    if (!a) return setHasil("Alamat harus diawali http:// atau https://, contoh http://192.168.1.10:3000");
    await onSimpan(a);
    setTeks(a);
    setHasil("Alamat server disimpan.");
  }

  return (
    <View style={{ marginTop: 18, borderWidth: 1, borderColor: WARNA.abuGaris, borderRadius: 10, padding: 12 }}>
      <Text style={{ fontSize: 13, fontWeight: "600", marginBottom: 6 }}>Alamat server</Text>
      <TextInput
        value={teks}
        onChangeText={setTeks}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="http://192.168.1.10:3000"
        style={{ height: 44, borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 10, paddingHorizontal: 12, fontSize: 15 }}
      />
      {hasil ? <Text style={{ fontSize: 12, marginTop: 8, color: hasil.startsWith("Terhubung") || hasil.endsWith("disimpan.") ? WARNA.hitam : WARNA.merah }}>{hasil}</Text> : null}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
        <Tombol judul="Uji" garis onPress={uji} sedang={sedang} gaya={{ flex: 1, height: 42 }} />
        <Tombol judul="Simpan" onPress={simpan} mati={sedang} gaya={{ flex: 1, height: 42 }} />
      </View>
      <View style={{ alignItems: "center", marginTop: 6 }}>
        <TombolTeks judul="Tutup" onPress={() => setTerbuka(false)} />
      </View>
    </View>
  );
}
