# Sistem Informasi Kedai Kopi Senja

UKK RPL 2026/2027, Soal 3 Varian C (Kafe).

> Tanda **ISI** di dokumen ini menandai hal yang harus diisi atau dicek pemilik repositori sebelum dikumpulkan. Hapus tanda itu setelah diisi.

## 1. Ringkasan

Kedai Kopi Senja adalah kafe satu outlet milik Kak Rani. Masalahnya: pesanan, stok bahan, dan hitungan harga masih dicatat manual, sehingga stok sering meleset dan untung per menu tidak diketahui.

Sistem ini dipakai tiga jenis pengguna:

- **Kasir** (web desktop): membuat pesanan, mengubah status pesanan, membatalkan pesanan yang masih Baru, mencetak/melihat struk, dan mereset password pelanggan.
- **Manajer** (web desktop): mengelola bahan, menu, resep, batas minimum, stok masuk, dan melihat laporan (penjualan per menu, bahan menipis, margin). Manajer tidak membuat pesanan.
- **Pelanggan** (APK Android): daftar sendiri dengan nomor HP, melihat menu, memesan dengan memilih nomor meja, lalu memantau status dan struk pesanannya sendiri.

Alur kerjanya: data awal klien (CSV) diimpor, Manajer menyusun resep, harga bahan diambil dari layanan Supplier untuk menghitung HPP dan margin, lalu pesanan masuk dari Kasir atau APK. Setiap pesanan memotong stok sesuai resep, menolak pesanan kalau bahan tidak cukup, dan menyimpan "foto" harga supaya struk lama tidak berubah.

## 2. Teknologi

| Bagian | Teknologi | Alasan singkat |
|---|---|---|
| Server dan web | Next.js 16 (App Router) + TypeScript | Satu proyek untuk halaman web dan REST API; server action cocok untuk formulir Kasir/Manajer |
| Tampilan | Tailwind CSS | Cepat membuat tampilan sederhana hitam putih sesuai wireframe |
| Database | MySQL 8 lewat Prisma 7 (adapter MariaDB) | Skema tertulis di `schema.prisma`, ada migrasi, constraint, dan relasi |
| Login | bcryptjs (hash password) + jose (JWT) | Password tidak disimpan asli; token untuk APK dan cookie untuk web |
| Uang dan stok | `bigint` (sen dan mili) | Menghindari selisih pecahan desimal pada hitungan uang dan takaran |
| Tes | Vitest | Menguji aturan hitungan, impor CSV, Supplier, dan penerjemah API |
| APK | React Native + Expo (TypeScript) | Satu bahasa dengan server; aplikasi asli (bukan WebView) yang memanggil REST API |

## 3. Cara menjalankan server

Langkah ini ditulis untuk **Windows dan Linux** (perintah sama). Perlu Node.js 24, npm 11, dan MySQL 8 yang sudah menyala.

```bash
# 1. Ambil kode dan pasang pustaka
git clone <https://github.com/kahyangadewardiana/ukk-cafe.git> cafe
cd cafe/cafe-web
npm install

# 2. Buat database kosong di MySQL, misalnya bernama kedai_kopi_senja
#    (lewat MySQL Workbench atau: CREATE DATABASE kedai_kopi_senja;)

# 3. Isi konfigurasi
#    Buat berkas .env di folder cafe-web (berkas ini tidak ikut Git). ISI sesuai komputer Anda:
#      DATABASE_HOST=127.0.0.1
#      DATABASE_PORT=3306
#      DATABASE_USER=root
#      DATABASE_PASSWORD=<password MySQL>
#      DATABASE_NAME=kedai_kopi_senja
#      AUTH_SECRET=<teks acak minimal 32 karakter>
#      SUPPLIER_URL=<alamat layanan Supplier dari panitia, berakhiran /kafe>
#      SUPPLIER_API_KEY=<API key dari panitia>

# 4. Buat tabel (migrasi) dan Prisma Client
npx prisma migrate dev
npx prisma generate --config prisma7.config.ts

# 5. Data awal dan data demo (satu per satu, atau sekaligus dengan db:semua)
npm run db:seed      # akun Kasir dan Manajer
npm run db:master    # kategori menu (Minuman, Makanan)
npm run db:impor     # impor data awal CSV klien: bahan, menu, resep
npm run db:demo      # seeder data demo: stok Susu UHT = 0,3 liter
# atau: npm run db:semua

# 6. Jalankan server (-H 0.0.0.0 agar HP bisa menjangkau server)
npm run dev -- -H 0.0.0.0
```

Web terbuka di `http://localhost:3000/login`. Tes otomatis: `npm test`.

Catatan: API key dan alamat Supplier hanya ada di `.env`, tidak ada di kode. Setelah mengubah `.env`, hentikan lalu jalankan ulang `npm run dev`. Impor dan seeder aman dijalankan berulang (tidak menggandakan data).

## 4. Cara memasang APK

1. APK ada di folder **`/apk`** (berkas `.apk`). Salin ke HP Android (Android 8.0 / API 26 atau lebih baru), buka berkas itu, lalu izinkan "pasang dari sumber ini".
2. **HP dan komputer server harus di jaringan Wi-Fi yang sama.** Server dijalankan dengan `npm run dev -- -H 0.0.0.0`. Bila HP tidak terhubung, izinkan port 3000 di firewall komputer.
3. APK **tidak boleh memakai `localhost`** (di HP artinya HP itu sendiri). Atur alamat server: di layar **Masuk** atau **Daftar**, ketuk **Atur alamat server**, isi `http://<IP-komputer>:3000` (cari IP dengan `ipconfig` di Windows atau `ip addr` di Linux), ketuk **Uji**, lalu **Simpan**. Alamat ini tersimpan di HP, jadi tidak perlu membuat ulang APK bila IP berubah.
4. Cara membuat APK dari kode (bila perlu): lihat `cafe-mobile/MOBILE_PANDUAN.md` (EAS atau gradle).

## 5. Akun uji

| Peran | Login | Password | Cara dibuat |
|---|---|---|---|
| Kasir | username `kasir01` | `Kasir1234` | seeder (`npm run db:seed`) |
| Manajer | username `manajer01` | `Manajer1234` | seeder (`npm run db:seed`) |
| Pelanggan (APK) | nomor HP `081234567890` | `Pelanggan123` | **ISI:** daftarkan dulu lewat layar Daftar di APK (nomor dan password ini); tidak di-seed karena pendaftaran sendiri termasuk butir yang diuji |

Password di atas hanya untuk uji.

## 6. Letak berkas

| Hal | Letak |
|---|---|
| Skema database | `cafe-web/prisma/schema.prisma` |
| Migrasi | `cafe-web/prisma/migrations/` |
| Seeder akun staf | `cafe-web/prisma/seed.ts` (`npm run db:seed`) |
| Seeder kategori menu | `cafe-web/prisma/master.ts` (`npm run db:master`), data `cafe-web/data/Data_Seeder_CSV/master_kategori_menu.csv` |
| Impor data awal CSV | `cafe-web/prisma/impor.ts` (`npm run db:impor`), aturan di `cafe-web/src/lib/impor.ts`, berkas klien di `cafe-web/data/Data_Awal/` |
| **Seeder data demo** | `cafe-web/prisma/demo.ts`, dijalankan dengan **`npm run db:demo`** setelah `db:impor`. Bahan yang disiapkan: **Susu UHT** diubah menjadi 0,3 liter (300 ml); tidak menghapus data dan tidak membuat pesanan; hasilnya sama bila diulang |
| Layanan Supplier | `cafe-web/src/lib/supplier.ts` dan `supplier-service.ts` |
| REST API untuk APK | `cafe-web/src/app/api/` |
| Aplikasi Android | `cafe-mobile/` |
| ERD / UML | `docs/erd/` dan `docs/uml/` |
| Penjelasan alur lengkap | `PANDUAN_SISTEM.md` |

## 7. Keputusan saya

Hal yang diserahkan klien ("Anda tentukan sendiri") dan keputusan yang saya ambil:

**Akun dan format**
- Nomor HP: spasi, `-`, `(`, `)`, `.` dibuang; awalan `+62` diubah menjadi `0`; sisanya harus angka, 10 sampai 15 digit. Nomor dengan huruf atau kurang dari 10 digit ditolak. Nomor tidak boleh dipakai dua akun.
- Password minimal 8 karakter (maksimal 72 byte, batas bcrypt). Password sementara hasil reset Kasir berisi 8 karakter tanpa huruf yang mirip (`0 O 1 l I`), tampil sekali, dan pelanggan wajib menggantinya (server menolak permintaan lain dengan kode `PASSWORD_CHANGE_REQUIRED` sampai diganti).
- Nomor pesanan berbentuk `KS-0007`.

**Pesanan, harga, dan stok**
- Harga menu disimpan di pesanan saat pesanan dibuat ("foto harga"). Struk dan laporan pendapatan membaca angka tersimpan itu, jadi tidak berubah walau harga menu diubah.
- Struk: subtotal, service 5% dari subtotal, pajak 10% dari (subtotal + service), total. Tiap angka dibulatkan ke sen terdekat (0,5 naik) sendiri-sendiri.
- Stok dipotong saat pesanan dibuat (takaran resep x porsi). Pembatalan mengembalikan persis jumlah yang dulu dipotong (dicatat per item). Kebutuhan bahan dijumlahkan lintas item sebelum dibandingkan dengan stok; stok yang tepat sama dengan kebutuhan dianggap cukup. Pemotongan dijaga di dalam perintah database sehingga dua pesanan bersamaan tidak membuat stok minus.
- Satu item maksimal 999 porsi; menu kembar di satu pesanan digabung.
- Bahan dan menu tidak dihapus: menu hanya dinonaktifkan. Stok awal bahan 0 dan hanya bertambah lewat Stok Masuk. Menyimpan resep mengganti seluruh resep lama dalam satu paket.
- Status menu dihitung otomatis dengan urutan: Nonaktif, Belum ada resep, Habis, Tersedia.
- Laporan penjualan menghitung pesanan Baru, Diproses, dan Selesai (hanya Dibatalkan dikecualikan); periode memakai tanggal pembuatan pesanan (jam Jakarta), tanggal akhir ikut dihitung; pendapatan = jumlah subtotal item tanpa service dan pajak.
- HPP dan margin tampil "-" bila ada bahan tanpa harga (tidak ada angka karangan).

**Data awal CSV yang belum rapi (butir 10)**

| Masalah | Penanganan |
|---|---|
| Satuan bahan campur (kg, g, liter, ml, pcs) | Diubah ke satuan dasar: kg menjadi g dan liter menjadi ml (stok dikali 1000, harga per satuan dibagi 1000). Contoh: 5 kg @ Rp180.000/kg menjadi 5.000 g @ Rp180/g |
| Nama bahan di resep salah ketik (mis. `arabica`) | Dicocokkan persis dulu (huruf besar/kecil dan spasi tidak dihiraukan); bila tidak ada, ke bahan yang paling mirip dengan selisih 1 huruf (2 huruf untuk nama 12 karakter ke atas). Bila ada dua kandidat sama dekatnya, atau angka di nama berbeda (Gelas 12 oz vs 16 oz), tidak ditebak: baris ditolak dan dilaporkan |
| Bahan di resep yang tidak ada di `bahan.csv` (`Susu oat`, `Sirup vanila`) | Tidak diimpor; dilaporkan. Menunya tetap dibuat dengan bahan lain yang valid |
| Batas minimum stok | Semua bahan diawali 0 |
| Nama bahan atau menu kembar, baris rusak | Baris pertama dipakai; yang lain ditolak dan dilaporkan; impor tidak berhenti |

Impor berjalan dalam satu transaksi (gagal di tengah = tidak ada yang tersimpan), aman diulang (data yang sudah ada dilewati, resep hanya untuk menu baru), dan menulis laporan ke layar serta `laporan-impor.txt`. Hasil pada data klien: 20 bahan dan 14 menu masuk; dari 65 baris resep, 63 masuk dan 2 ditolak; 1 nama dicocokkan (`arabica` menjadi `arabika`).

**Supplier (butir 11)**
- Dipanggil dari server, bukan dari APK. Alamat dan API key hanya di `.env`. Batas waktu 5 detik.
- Bila gagal (alamat salah, jaringan mati, timeout, 401, jawaban rusak), sistem tidak error: HPP dan margin memakai harga terakhir yang tersimpan dan layar menampilkan tanggal pembaruannya.
- Bahan dicocokkan dengan nama (bukan kode). Nama tak dikenal atau satuan berbeda dilewati. Harga baru disimpan satu paket.

**APK**
- React Native + Expo, bukan WebView; semua data lewat REST API. Token login hanya di ingatan aplikasi (ditutup berarti masuk lagi); yang disimpan di HP hanya alamat server. Status pesanan dimuat ulang tiap 10 detik (tanpa notifikasi push).
- API memakai fungsi pesanan yang sama dengan Kasir, sehingga aturan stok, meja, dan biaya otomatis sama. Pemilik pesanan diambil dari token. Pesanan milik orang lain dan nomor yang tidak ada sama-sama dijawab 404. Pelanggan tidak punya jalan untuk membatalkan pesanan.

## 8. Lembar self-check

Klaim "Ya" berarti saya sudah mencoba sendiri butir itu. **ISI:** ubah menjadi "Tidak" untuk butir yang belum Anda coba sendiri atau belum jalan.

| No | Butir penerimaan | Klaim | Langkah uji singkat |
|---|---|---|---|
| 1 | Kelola bahan, menu (bisa dinonaktifkan), resep multi bahan | Ya | Manajer: tambah bahan `Susu UHT`, coba `susu uht` lagi (ditolak); tambah menu, isi resep 3 bahan; nonaktifkan menu |
| 2 | Stok masuk; batas minimum; daftar bahan menipis mengikuti | Ya | Manajer: catat Stok Masuk (jumlah 0 dan tanggal besok ditolak); ubah batas minimum, lihat Laporan > Bahan Menipis (sama dengan batas tetap muncul) |
| 3 | Pesanan multi item; stok berkurang sesuai resep x porsi; menu tanpa resep/nonaktif tidak bisa dipesan | Ya | Kasir: pesan Latte x2 + Cappuccino x1; cek stok di Kelola Bahan; menu tanpa resep tombolnya mati |
| 4 | Pesanan ditolak bila bahan tidak cukup, kebutuhan gabungan dihitung (inti) | Ya | Setelah `db:demo` (Susu UHT 300 ml): Latte x3 ditolak (butuh 450 ml); Latte x2 berhasil (pas 300 ml); dua menu berbahan susu yang sama ditolak bila gabungannya melebihi stok |
| 5 | Menu otomatis Habis bila bahan tidak cukup untuk 1 porsi | Ya | Habiskan stok susu lewat pesanan; Daftar Menu Kasir menampilkan status Habis |
| 6 | Status berjenjang, loncat ditolak; batal hanya saat Baru, hanya Kasir, stok kembali | Ya | Kasir: Baru, Proses, Selesaikan; tombol Batalkan hilang setelah Diproses; batalkan pesanan Baru dan stok kembali; Manajer tidak punya tombol |
| 7 | Struk: subtotal, service 5%, pajak 10% (urutan benar), total; struk lama tidak berubah (inti) | Ya | Pesan subtotal 80.000: service 4.000, pajak 8.400, total 92.400; ubah harga menu, buka struk lama: tidak berubah |
| 8 | HPP dan margin per menu dari resep | Ya | Manajer: halaman Menu atau Laporan > Margin; Latte HPP Rp6.640, margin Rp21.360 (data impor) |
| 9 | Laporan (penjualan per menu, bahan menipis, margin) dan hak akses | Ya | Manajer membuka 3 tab laporan; login Kasir lalu ketik `/manajer/menu` langsung: Akses ditolak; Manajer ketik `/kasir/buat-pesanan`: ditolak; Daftar Menu Kasir tanpa resep/HPP/margin |
| 10 | Data awal CSV: satuan dinormalkan, salah ketik dicocokkan, bahan tak dikenal tidak diimpor, batas minimum awal 0 | Ya | `npm run db:semua`; periksa laporan impor, Biji kopi arabika 5.000 g @ Rp180, Flat White memakai arabika, Latte tanpa Susu oat; jalankan `db:impor` lagi: semuanya dilewati |
| 11 | Integrasi Supplier (API key), fallback harga terakhir + tanggal | Ya | Banner "Harga bahan dari Supplier (diperbarui ...)"; ubah `SUPPLIER_URL` atau key jadi salah, mulai ulang: halaman tetap terbuka, harga lama dan tanggalnya tampil |
| 12 | Akun pelanggan lengkap (APK) | Ya | APK: daftar (nomor kurang dari 10 digit, ada huruf, password 7 karakter ditolak; nomor kembar ditolak); login; ganti password; Kasir reset password, login lagi diwajibkan ganti; keluar |
| 13 | Pelanggan memesan dengan nomor meja; aturan sama dengan Kasir; satu pesanan Baru | Ya | APK: pilih menu, meja 1 sampai 10, Tunai/QRIS, Pesan Sekarang; pesan lagi saat pesanan pertama masih Baru: ditolak; setelah Kasir memproses, boleh |
| 14 | Pelanggan memantau status dan struk pesanannya sendiri; pesanan orang lain tidak bisa dibuka | Ya | APK: Pesanan Saya dan Struk; Kasir mengubah status, tampilan ikut berubah; API `GET /api/pesanan/<id milik orang lain>` menjawab 404 |

**Fitur opsional (O1 sampai O5):** tidak ada yang dikerjakan.

## 9. Belum selesai / keterbatasan

- **ISI (jujur):** status APK. Tuliskan apakah berkas APK sudah ada di `/apk` dan apakah semua alur di HP sudah dicoba (daftar, masuk, pesan, status, struk, ganti password).
- Tidak ada gambar dan deskripsi menu di APK (soal tidak memintanya); gambar menu di web berupa kotak abu-abu.
- Status pesanan di APK diperbarui dengan memuat ulang tiap 10 detik, bukan notifikasi push.
- Token login APK tidak disimpan di HP: aplikasi ditutup berarti masuk lagi.
- Alamat server dalam APK memakai `http://` (tanpa HTTPS) untuk jaringan lokal.
- Tampilan web untuk layar HP tidak dikerjakan (tidak wajib).
- **ISI (bila ada):** butir lain yang belum berjalan sempurna.

## 10. Referensi dan Bantuan

Saya memakai **Claude (asisten AI dari Anthropic)** sebagai asisten selama pengerjaan:

- Membantu merancang diagram (activity, ERD) dan wireframe.
- Menulis rancangan awal kode (aturan hitungan, impor CSV, integrasi Supplier, aplikasi Android) 
- Membantu menganalisis

Alat dan dokumentasi lain: dokumentasi resmi Next.js, Prisma, Expo/React Native, Tailwind CSS; dokumen soal UKK dan dokumentasi layanan Supplier dari panitia.
