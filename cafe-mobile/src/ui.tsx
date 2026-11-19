// FILE INI: potongan tampilan kecil yang dipakai berulang-ulang (tombol, kolom isian, kotak pesan, dll).
// Gayanya hitam-putih, sama dengan wireframe. Tidak ada aturan bisnis di sini, hanya tampilan.

import React from "react";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { StyleProp, TextInputProps, ViewStyle } from "react-native";
import type { StatusMenu } from "./api";

export const WARNA = {
  hitam: "#111111",
  putih: "#ffffff",
  abuMuda: "#f3f3f3",
  abuGaris: "#d4d4d4",
  abuTeks: "#6b6b6b",
  merah: "#b00020",
  merahMuda: "#fdecee",
};

// ------------------------------------------------------------------ TOMBOL
export function Tombol({
  judul,
  onPress,
  mati = false,
  sedang = false,
  garis = false,
  gaya,
}: {
  judul: string;
  onPress: () => void;
  mati?: boolean;
  sedang?: boolean; // true = sedang menunggu jawaban server (tombol tidak bisa ditekan dua kali)
  garis?: boolean; // true = tombol putih berbingkai
  gaya?: StyleProp<ViewStyle>;
}) {
  const nonaktif = mati || sedang;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={nonaktif}
      style={[
        s.tombol,
        garis ? s.tombolGaris : s.tombolHitam,
        nonaktif && (garis ? s.tombolGarisMati : s.tombolMati),
        gaya,
      ]}
    >
      {sedang ? (
        <ActivityIndicator color={garis ? WARNA.hitam : WARNA.putih} />
      ) : (
        <Text style={[s.tombolTeks, garis ? { color: WARNA.hitam } : { color: WARNA.putih }]}>{judul}</Text>
      )}
    </Pressable>
  );
}

// Tombol berupa tulisan saja (tautan).
export function TombolTeks({ judul, onPress }: { judul: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ paddingVertical: 6 }}>
      <Text style={{ color: WARNA.hitam, fontWeight: "600", textDecorationLine: "underline", fontSize: 14 }}>{judul}</Text>
    </Pressable>
  );
}

// ------------------------------------------------------------------ KOLOM ISIAN
export function Kolom({
  label,
  bantuan,
  galat,
  ...sisa
}: TextInputProps & { label: string; bantuan?: string; galat?: string | null }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#9a9a9a"
        autoCapitalize="none"
        autoCorrect={false}
        {...sisa}
        style={[s.kolom, galat ? { borderColor: WARNA.merah } : null]}
      />
      {galat ? <Text style={s.galatKecil}>{galat}</Text> : bantuan ? <Text style={s.bantuan}>{bantuan}</Text> : null}
    </View>
  );
}

// ------------------------------------------------------------------ KOTAK PESAN
export function KotakPesan({ jenis, children }: { jenis: "galat" | "info"; children: ReactNode }) {
  const galat = jenis === "galat";
  return (
    <View
      accessibilityRole={galat ? "alert" : undefined}
      style={[s.kotakPesan, galat ? { backgroundColor: WARNA.merahMuda, borderColor: WARNA.merah } : { backgroundColor: WARNA.abuMuda, borderColor: WARNA.abuGaris }]}
    >
      <Text style={{ color: galat ? WARNA.merah : WARNA.hitam, fontSize: 13, lineHeight: 18 }}>{children}</Text>
    </View>
  );
}

// ------------------------------------------------------------------ PILIHAN (chip)
export function Chip({ teks, aktif, onPress }: { teks: string; aktif: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[s.chip, aktif ? { backgroundColor: WARNA.hitam, borderColor: WARNA.hitam } : null]}
    >
      <Text style={{ color: aktif ? WARNA.putih : WARNA.hitam, fontSize: 13, fontWeight: "600" }}>{teks}</Text>
    </Pressable>
  );
}

// ------------------------------------------------------------------ LABEL STATUS MENU
export const LABEL_STATUS_MENU: Record<StatusMenu, string> = {
  TERSEDIA: "Tersedia",
  HABIS: "Habis",
  NONAKTIF: "Nonaktif",
  BELUM_ADA_RESEP: "Belum ada resep",
};

// Gaya sama dengan di web: Tersedia putih, Habis abu-abu, Nonaktif hitam, Belum ada resep garis putus-putus.
export function LabelStatus({ status }: { status: StatusMenu }) {
  const gaya =
    status === "TERSEDIA"
      ? { backgroundColor: WARNA.putih, borderColor: WARNA.hitam }
      : status === "HABIS"
        ? { backgroundColor: "#d4d4d4", borderColor: WARNA.hitam }
        : status === "NONAKTIF"
          ? { backgroundColor: WARNA.hitam, borderColor: WARNA.hitam }
          : { backgroundColor: WARNA.putih, borderColor: WARNA.hitam, borderStyle: "dashed" as const };
  return (
    <View style={[s.label2, gaya]}>
      <Text style={{ fontSize: 11, fontWeight: "700", color: status === "NONAKTIF" ? WARNA.putih : WARNA.hitam }}>
        {LABEL_STATUS_MENU[status]}
      </Text>
    </View>
  );
}

// Kotak abu-abu pengganti gambar menu (soal tidak meminta gambar menu).
export function KotakGambar({ ukuran, tinggi }: { ukuran?: number; tinggi?: number }) {
  return (
    <View
      style={{
        width: ukuran ?? "100%",
        height: tinggi ?? ukuran ?? 160,
        backgroundColor: "#d4d4d4",
        borderRadius: 10,
      }}
    />
  );
}

// ------------------------------------------------------------------ KEPALA LAYAR
export function Kepala({ judul, onKembali }: { judul: string; onKembali?: () => void }) {
  return (
    <View style={s.kepala}>
      {onKembali ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={onKembali} hitSlop={10} style={{ paddingRight: 12 }}>
          <Text style={{ fontSize: 26, lineHeight: 28 }}>‹</Text>
        </Pressable>
      ) : null}
      <Text style={{ fontSize: 20, fontWeight: "700" }}>{judul}</Text>
    </View>
  );
}

// ------------------------------------------------------------------ BAR TAB BAWAH
export type Tab = "menu" | "pesanan" | "akun";

export function BarTab({ aktif, onPilih, jarakBawah }: { aktif: Tab; onPilih: (t: Tab) => void; jarakBawah: number }) {
  const daftar: { id: Tab; teks: string }[] = [
    { id: "menu", teks: "Menu" },
    { id: "pesanan", teks: "Pesanan" },
    { id: "akun", teks: "Akun" },
  ];
  return (
    <View style={[s.bar, { paddingBottom: Math.max(jarakBawah, 8) }]}>
      {daftar.map((t) => (
        <Pressable key={t.id} accessibilityRole="button" onPress={() => onPilih(t.id)} style={s.barItem}>
          <Text style={{ fontSize: 14, fontWeight: aktif === t.id ? "800" : "500", color: aktif === t.id ? WARNA.hitam : WARNA.abuTeks }}>{t.teks}</Text>
          <View style={{ height: 3, width: 24, marginTop: 4, backgroundColor: aktif === t.id ? WARNA.hitam : "transparent" }} />
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  tombol: { height: 48, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  tombolHitam: { backgroundColor: WARNA.hitam },
  tombolMati: { backgroundColor: "#a3a3a3" },
  tombolGaris: { backgroundColor: WARNA.putih, borderWidth: 1, borderColor: WARNA.hitam },
  tombolGarisMati: { borderColor: "#a3a3a3" },
  tombolTeks: { fontSize: 15, fontWeight: "700" },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  kolom: { height: 48, borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 10, paddingHorizontal: 12, fontSize: 16, color: WARNA.hitam, backgroundColor: WARNA.putih },
  bantuan: { fontSize: 12, color: WARNA.abuTeks, marginTop: 4 },
  galatKecil: { fontSize: 12, color: WARNA.merah, marginTop: 4 },
  kotakPesan: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14 },
  chip: { borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 20, paddingHorizontal: 14, height: 34, alignItems: "center", justifyContent: "center", marginRight: 8, backgroundColor: WARNA.putih },
  label2: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" },
  kepala: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  bar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: WARNA.hitam, backgroundColor: WARNA.putih, paddingTop: 8 },
  barItem: { flex: 1, alignItems: "center" },
});
