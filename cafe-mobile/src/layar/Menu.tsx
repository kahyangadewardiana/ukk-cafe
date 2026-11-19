// FILE INI: layar MENU (wireframe M03 dan M10). Daftar menu + cari + saring kategori.
// - Menu berstatus Habis / Nonaktif / Belum ada resep tampil, tapi tidak bisa dipesan.
// - Kalau Pelanggan masih punya pesanan berstatus Baru, muncul kotak peringatan (M10).
// - Kalau keranjang berisi, ada tombol hitam di bawah: "Lihat Pesanan · 4 item · Rp100.000" (M03).

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { pesanGalat, type MenuApi } from "../api";
import { formatRupiah, formatSen } from "../format";
import { jumlahDi, subtotalSen, totalPorsi, type ItemKeranjang } from "../keranjang";
import { Chip, KotakGambar, KotakPesan, LabelStatus, Tombol, WARNA } from "../ui";

export default function Menu({
  menus,
  adaBaru,
  keranjang,
  muat,
  onBuka,
  onKeKonfirmasi,
  onKePesanan,
  info,
}: {
  menus: MenuApi[];
  adaBaru: boolean;
  keranjang: ItemKeranjang[];
  muat: () => Promise<void>;
  onBuka: (menu: MenuApi) => void;
  onKeKonfirmasi: () => void;
  onKePesanan: () => void;
  info: string | null;
}) {
  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState<string | null>(null); // null = Semua
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  const segarkan = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    try {
      await muat();
    } catch (e) {
      setGalat(pesanGalat(e));
    }
    setMemuat(false);
  }, [muat]);

  // Muat menu saat layar dibuka.
  useEffect(() => {
    void segarkan();
  }, [segarkan]);

  const namaKategori = (m: MenuApi): string => m.kategori ?? "Lainnya";
  const daftarKategori = useMemo(() => Array.from(new Set(menus.map(namaKategori))).sort(), [menus]);
  const tampil = menus.filter(
    (m) => (kategori === null || namaKategori(m) === kategori) && m.nama.toLowerCase().includes(cari.trim().toLowerCase()),
  );

  const porsi = totalPorsi(keranjang);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
        <Text style={{ fontSize: 22, fontWeight: "800", marginBottom: 10 }}>Menu</Text>
        {info ? <KotakPesan jenis="info">{info}</KotakPesan> : null}
        {adaBaru ? (
          <KotakPesan jenis="info">
            Anda masih punya pesanan berstatus Baru. Pesanan baru bisa dibuat setelah itu diproses.
          </KotakPesan>
        ) : null}
        {galat ? <KotakPesan jenis="galat">{galat}</KotakPesan> : null}
        <TextInput
          value={cari}
          onChangeText={setCari}
          placeholder="Cari menu"
          placeholderTextColor="#9a9a9a"
          style={{ height: 44, borderWidth: 1, borderColor: WARNA.hitam, borderRadius: 10, paddingHorizontal: 12, fontSize: 15, marginBottom: 10 }}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 6 }}>
          <Chip teks="Semua" aktif={kategori === null} onPress={() => setKategori(null)} />
          {daftarKategori.map((k) => (
            <Chip key={k} teks={k} aktif={kategori === k} onPress={() => setKategori(k)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={tampil}
        keyExtractor={(m: MenuApi) => String(m.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
        refreshControl={<RefreshControl refreshing={memuat} onRefresh={segarkan} />}
        ListEmptyComponent={
          <Text style={{ textAlign: "center", color: WARNA.abuTeks, marginTop: 40 }}>
            {memuat ? "Memuat menu..." : menus.length === 0 ? "Belum ada menu." : "Tidak ada menu yang cocok."}
          </Text>
        }
        renderItem={({ item: m }: { item: MenuApi }) => {
          const dipesan = jumlahDi(keranjang, m.id);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => onBuka(m)}
              style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: WARNA.abuGaris }}
            >
              <KotakGambar ukuran={64} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: "700" }}>{m.nama}</Text>
                <Text style={{ fontSize: 13, color: WARNA.abuTeks, marginBottom: 4 }}>
                  {namaKategori(m)} · {formatRupiah(m.harga)}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <LabelStatus status={m.status} />
                  {m.status !== "TERSEDIA" ? (
                    <Text style={{ fontSize: 12, color: WARNA.abuTeks }}>Tidak dapat dipesan</Text>
                  ) : dipesan > 0 ? (
                    <Text style={{ fontSize: 12, fontWeight: "600" }}>{dipesan} di pesanan</Text>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      {adaBaru ? (
        <View style={{ padding: 16 }}>
          <Tombol judul="Lihat Pesanan" onPress={onKePesanan} />
        </View>
      ) : porsi > 0 ? (
        <View style={{ padding: 16 }}>
          <Tombol judul={`Lihat Pesanan · ${porsi} item · ${formatSen(subtotalSen(keranjang))}`} onPress={onKeKonfirmasi} />
        </View>
      ) : null}
    </View>
  );
}
