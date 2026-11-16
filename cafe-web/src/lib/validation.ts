// Mengatur aturan validasi nomor HP dan password sesuai ketentuan aplikasi.

// Batas minimal dan maksimal password.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72;

// Membersihkan format nomor HP dan mengubah awalan +62 menjadi 0.
export function normalisasiNomorHp(raw: string): string {
  let s = raw.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("+62")) s = "0" + s.slice(3);
  return s;
}

export type HasilNomorHp = { value: string } | { error: string };

// Memeriksa format dan panjang nomor HP sebelum digunakan.
export function validasiNomorHp(raw: string): HasilNomorHp {
  const s = normalisasiNomorHp(raw);
  if (s === "") return { error: "Nomor HP wajib diisi" };
  if (/[A-Za-z]/.test(s)) return { error: "Nomor HP tidak boleh berisi huruf" };
  if (!/^\d+$/.test(s)) return { error: "Nomor HP hanya boleh berisi angka" };
  if (s.length < 10) return { error: "Nomor HP minimal 10 digit" };
  if (s.length > 15) return { error: "Nomor HP maksimal 15 digit" };
  return { value: s };
}

// Memeriksa panjang password dan mengembalikan pesan jika tidak valid.
export function validasiPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Password minimal ${PASSWORD_MIN} karakter`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return `Password terlalu panjang (maksimal ${PASSWORD_MAX_BYTES} karakter)`;
  }
  return null;
}