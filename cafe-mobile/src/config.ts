// FILE INI: alamat server bawaan yang dipanggil APK.
//
// APK TIDAK BOLEH memanggil "localhost", karena di HP, "localhost" artinya HP itu sendiri, bukan komputermu.
// Alamat yang benar adalah alamat IP komputer di jaringan Wi-Fi yang sama, contoh: http://192.168.1.10:3000
//
// Ada dua cara mengatur alamatnya:
//   1. Saat membuat APK: isi file ".env" di folder mobile:  EXPO_PUBLIC_API_URL=http://192.168.1.10:3000
//   2. Setelah APK terpasang: di layar Masuk atau Daftar, ketuk "Atur alamat server", ketik alamatnya, Simpan.
//      (Cara kedua berguna kalau IP komputer berubah, jadi APK tidak perlu dibuat ulang.)
//
// Kalau dua-duanya tidak diisi, dipakai 10.0.2.2. Itu alamat khusus "komputer tempat emulator Android berjalan".

declare const process: { env: Record<string, string | undefined> };

export const ALAMAT_SERVER_BAWAAN: string = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3000").replace(/\/+$/, "");

// Kunci tempat alamat server disimpan di HP (supaya tidak hilang saat aplikasi ditutup).
export const KUNCI_ALAMAT = "alamat_server";

// Kalau server tidak menjawab dalam sekian milidetik, dianggap tidak terhubung.
export const BATAS_WAKTU_MS = 10000;
