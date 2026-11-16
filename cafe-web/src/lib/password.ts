// Fungsi untuk membuat password sementara pelanggan.

import { randomInt } from "node:crypto";

// Daftar karakter yang digunakan tanpa huruf dan angka yang mirip.
const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

// Menentukan panjang password sementara sebanyak 8 karakter.
export const PANJANG_PASSWORD_SEMENTARA = 8;

export function buatPasswordSementara(): string {
  let hasil = "";

  // Membuat password dengan mengambil karakter secara acak.
  for (let i = 0; i < PANJANG_PASSWORD_SEMENTARA; i++) {
    hasil += HURUF[randomInt(HURUF.length)];
  }
  return hasil;
}