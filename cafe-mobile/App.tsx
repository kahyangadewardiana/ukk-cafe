// Mengatur perpindahan layar dan data utama aplikasi Android Pelanggan.
// Tampilan setiap layar ada di folder src/layar, sedangkan komunikasi server ada di src/api.ts.
//
// Navigasi menggunakan satu variabel bernama "layar" untuk menentukan halaman yang ditampilkan.
// Tombol Kembali Android diatur menggunakan BackHandler.

import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useCallback, useEffect, useState } from "react";
import { BackHandler, StatusBar, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import * as api from "./src/api";
import { ALAMAT_SERVER_BAWAAN, KUNCI_ALAMAT } from "./src/config";
import { teksUangKeSen } from "./src/format";
import { hapusItem, jumlahDi, pasangJumlah, type ItemKeranjang } from "./src/keranjang";
import Akun from "./src/layar/Akun";
import Daftar from "./src/layar/Daftar";
import Detail from "./src/layar/Detail";
import GantiPassword from "./src/layar/GantiPassword";
import Konfirmasi from "./src/layar/Konfirmasi";
import Masuk from "./src/layar/Masuk";
import Menu from "./src/layar/Menu";
import Pesanan from "./src/layar/Pesanan";
import Struk from "./src/layar/Struk";
import { BarTab, WARNA, type Tab } from "./src/ui";

// Menentukan semua jenis layar yang tersedia di aplikasi.
type Layar =
  | { nama: "masuk" }
  | { nama: "daftar" }
  | { nama: "wajibGanti" } // Layar M15
  | { nama: "menu" } // Layar M03 dan M10
  | { nama: "detail"; menuId: number } // Layar M04-M07
  | { nama: "konfirmasi" } // Layar M08 dan M09
  | { nama: "pesanan" } // Layar M11
  | { nama: "struk"; id: number } // Layar M12
  | { nama: "akun" } // Layar M13
  | { nama: "gantiPassword" }; // Layar M14

export default function App() {
  return (
    <SafeAreaProvider>
      <Aplikasi />
    </SafeAreaProvider>
  );
}

function Aplikasi() {
  const jarak = useSafeAreaInsets(); // Mengatur jarak agar tampilan tidak tertutup bagian atas dan bawah HP.

  const [siap, setSiap] = useState(false); // Menandakan apakah alamat server sudah selesai dibaca.
  const [alamat, setAlamat] = useState(ALAMAT_SERVER_BAWAAN);
  const [user, setUser] = useState<api.Pengguna | null>(null);
  const [layar, setLayar] = useState<Layar>({ nama: "masuk" });
  const [info, setInfo] = useState<string | null>(null); // Menyimpan pesan yang ditampilkan di layar berikutnya.
  const [nomorAwal, setNomorAwal] = useState(""); // Mengisi nomor HP otomatis setelah pengguna mendaftar.
  const [keranjang, setKeranjang] = useState<ItemKeranjang[]>([]);
  const [menus, setMenus] = useState<api.MenuApi[]>([]);
  const [adaBaru, setAdaBaru] = useState(false); // Menandakan apakah pelanggan masih punya pesanan Baru.

  // Berpindah ke layar lain dan mengirim pesan jika diperlukan.
  const pindah = useCallback((l: Layar, pesan: string | null = null) => {
    setInfo(pesan);
    setLayar(l);
  }, []);

  // Mengeluarkan pengguna dan menghapus data sementara miliknya.
  const keluar = useCallback((pesan: string | null = null) => {
    api.aturToken(null);
    setUser(null);
    setKeranjang([]);
    setMenus([]);
    setAdaBaru(false);
    setInfo(pesan);
    setLayar({ nama: "masuk" });
  }, []);

  // Membaca alamat server yang pernah disimpan saat aplikasi dibuka.
  useEffect(() => {
    (async () => {
      try {
        const tersimpan = await AsyncStorage.getItem(KUNCI_ALAMAT);
        if (tersimpan) {
          api.aturAlamat(tersimpan);
          setAlamat(tersimpan);
        }
      } catch {
        // Jika gagal membaca penyimpanan, gunakan alamat server bawaan.
      }
      setSiap(true);
    })();
  }, []);

  // Mengatur tindakan saat server menolak token atau meminta pengguna mengganti password.
  useEffect(() => {
    api.pasangPenjaga({
      sesiHabis: () => keluar("Sesi berakhir. Silakan masuk lagi."),
      wajibGanti: () => {
        setUser((u) => (u ? { ...u, wajibGantiPassword: true } : u));
        setInfo(null);
        setLayar({ nama: "wajibGanti" });
      },
    });
  }, [keluar]);

  // Mengatur fungsi tombol Kembali bawaan Android sesuai layar yang sedang dibuka.
  useEffect(() => {
    const langganan = BackHandler.addEventListener("hardwareBackPress", () => {
      switch (layar.nama) {
        case "detail":
        case "konfirmasi":
        case "pesanan":
        case "akun":
          pindah({ nama: "menu" });
          return true;
        case "struk":
          pindah({ nama: "pesanan" });
          return true;
        case "gantiPassword":
          pindah({ nama: "akun" });
          return true;
        case "daftar":
          pindah({ nama: "masuk" });
          return true;
        default:
          return false; // Jika tidak ada aturan khusus, biarkan Android menangani tombol Kembali.
      }
    });
    return () => langganan.remove();
  }, [layar, pindah]);

  // Mengatur alamat server dan menyimpannya di penyimpanan HP.
  const simpanAlamat = useCallback(async (a: string) => {
    api.aturAlamat(a);
    setAlamat(a);
    try {
      await AsyncStorage.setItem(KUNCI_ALAMAT, a);
    } catch {
      // Jika gagal menyimpan, alamat tetap digunakan selama aplikasi terbuka.
    }
  }, []);

  // Mengambil daftar menu dan memeriksa apakah ada pesanan berstatus Baru.
  const muatMenu = useCallback(async () => {
    const [m, p] = await Promise.all([api.ambilMenu(), api.daftarPesanan()]);
    setMenus(m);
    setAdaBaru(p.some((x) => x.status === "BARU"));
  }, []);

  // Memperbarui informasi apakah pelanggan masih memiliki pesanan Baru.
  const kabariDaftarPesanan = useCallback((d: api.RingkasanPesanan[]) => {
    setAdaBaru(d.some((x) => x.status === "BARU"));
  }, []);

  if (!siap) return <View style={{ flex: 1, backgroundColor: WARNA.putih }} />;

  // Menentukan tab bawah yang aktif. Tab hanya tampil di layar Menu, Pesanan, dan Akun.
  const tabAktif: Tab | null = layar.nama === "menu" ? "menu" : layar.nama === "pesanan" ? "pesanan" : layar.nama === "akun" ? "akun" : null;
  const pilihTab = (t: Tab) => pindah({ nama: t });

  // Menampilkan komponen sesuai layar yang sedang dipilih.
  function isiLayar() {
    switch (layar.nama) {
      case "masuk":
        return (
          <Masuk
            alamat={alamat}
            onSimpanAlamat={simpanAlamat}
            nomorAwal={nomorAwal}
            info={info}
            keDaftar={() => pindah({ nama: "daftar" })}
            onBerhasil={(u) => {
              setUser(u);
              setKeranjang([]);
              pindah(u.wajibGantiPassword ? { nama: "wajibGanti" } : { nama: "menu" });
            }}
          />
        );
      case "daftar":
        return (
          <Daftar
            alamat={alamat}
            onSimpanAlamat={simpanAlamat}
            keMasuk={() => pindah({ nama: "masuk" })}
            onBerhasil={(nomor) => {
              setNomorAwal(nomor);
              pindah({ nama: "masuk" }, "Akun berhasil dibuat. Silakan masuk.");
            }}
          />
        );
      case "wajibGanti":
        return (
          <GantiPassword
            wajib
            onKembali={() => undefined}
            onKeluar={() => keluar()}
            onSelesai={() => {
              setUser((u) => (u ? { ...u, wajibGantiPassword: false } : u));
              pindah({ nama: "menu" }, "Password berhasil diganti.");
            }}
          />
        );
      case "menu":
        return (
          <Menu
            menus={menus}
            adaBaru={adaBaru}
            keranjang={keranjang}
            muat={muatMenu}
            info={info}
            onBuka={(m) => pindah({ nama: "detail", menuId: m.id })}
            onKeKonfirmasi={() => pindah({ nama: "konfirmasi" })}
            onKePesanan={() => pindah({ nama: "pesanan" })}
          />
        );
      case "detail": {
        const menu = menus.find((m) => m.id === layar.menuId);
        if (!menu) {
          pindah({ nama: "menu" });
          return null;
        }
        return (
          <Detail
            menu={menu}
            jumlahAwal={jumlahDi(keranjang, menu.id)}
            adaBaru={adaBaru}
            onKembali={() => pindah({ nama: "menu" })}
            onTambah={(jumlah) => {
              setKeranjang((k) => pasangJumlah(k, { menuId: menu.id, nama: menu.nama, hargaSen: teksUangKeSen(menu.harga) }, jumlah));
              pindah({ nama: "menu" });
            }}
          />
        );
      }
      case "konfirmasi":
        return (
          <Konfirmasi
            keranjang={keranjang}
            onHapus={(id) => setKeranjang((k) => hapusItem(k, id))}
            onKembali={() => pindah({ nama: "menu" })}
            onAdaBaru={() => setAdaBaru(true)}
            onBerhasil={(nomor) => {
              setKeranjang([]);
              setAdaBaru(true); // Menandai bahwa pesanan yang baru dibuat berstatus Baru.
              pindah({ nama: "pesanan" }, `Pesanan ${nomor} berhasil dibuat.`);
            }}
          />
        );
      case "pesanan":
        return <Pesanan info={info} onDaftar={kabariDaftarPesanan} onStruk={(id) => pindah({ nama: "struk", id })} />;
      case "struk":
        return <Struk id={layar.id} onKembali={() => pindah({ nama: "pesanan" })} />;
      case "akun":
        return (
          <Akun
            nomorTelepon={user?.nomorTelepon ?? ""}
            info={info}
            onGantiPassword={() => pindah({ nama: "gantiPassword" })}
            onKeluar={() => keluar()}
          />
        );
      case "gantiPassword":
        return (
          <GantiPassword
            wajib={false}
            onKembali={() => pindah({ nama: "akun" })}
            onKeluar={() => keluar()}
            onSelesai={() => pindah({ nama: "akun" }, "Password berhasil diganti.")}
          />
        );
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: WARNA.putih, paddingTop: jarak.top, paddingBottom: tabAktif ? 0 : jarak.bottom }}>
      <StatusBar barStyle="dark-content" />
      <View style={{ flex: 1 }}>{isiLayar()}</View>
      {tabAktif ? <BarTab aktif={tabAktif} onPilih={pilihTab} jarakBawah={jarak.bottom} /> : null}
    </View>
  );
}