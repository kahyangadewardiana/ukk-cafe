// FILE INI: membuat "password sementara" untuk pelanggan yang lupa password.
// Dipakai oleh Kasir saat menekan tombol "Reset Password".

import { randomInt } from "node:crypto";

// Ini daftar huruf dan angka yang boleh dipakai.
// Huruf yang mirip SENGAJA dibuang: angka 0 dan huruf O, angka 1 dan huruf l dan I.
// Kenapa? Supaya pelanggan tidak salah baca saat Kasir menyebutkan passwordnya.
const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

// Panjangnya 8, pas dengan aturan soal (password minimal 8 karakter).
export const PANJANG_PASSWORD_SEMENTARA = 8;

export function buatPasswordSementara(): string {
  let hasil = "";
  // Ulang 8 kali. Setiap kali, ambil SATU huruf secara acak dari daftar di atas.
  for (let i = 0; i < PANJANG_PASSWORD_SEMENTARA; i++) {
    // randomInt = acak yang aman (bukan Math.random yang bisa ditebak).
    hasil += HURUF[randomInt(HURUF.length)];
  }
  return hasil;
}
