// Aturan validasi akun (soal Lampiran A bagian 2, "Akun Pelanggan").
// Keputusan format nomor HP (tulis juga di README):
//  - Spasi, tanda "-", "(", ")" dan "." dibuang sebelum dicek.
//  - Awalan "+62" diubah menjadi "0" (+6281234567890 sama dengan 081234567890),
//    sehingga satu nomor tidak bisa terdaftar dua kali dengan penulisan berbeda.
//  - Hanya angka, minimal 10 digit (aturan soal), maksimal 15 digit (keputusan kami).
//  - Nomor yang mengandung huruf ditolak (aturan soal).

export const PASSWORD_MIN = 8;
// bcrypt hanya memakai 72 byte pertama password, jadi batas atas dipasang.
export const PASSWORD_MAX_BYTES = 72;

export function normalisasiNomorHp(raw: string): string {
  let s = raw.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("+62")) s = "0" + s.slice(3);
  return s;
}

export type HasilNomorHp = { value: string } | { error: string };

export function validasiNomorHp(raw: string): HasilNomorHp {
  const s = normalisasiNomorHp(raw);
  if (s === "") return { error: "Nomor HP wajib diisi" };
  if (/[A-Za-z]/.test(s)) return { error: "Nomor HP tidak boleh berisi huruf" };
  if (!/^\d+$/.test(s)) return { error: "Nomor HP hanya boleh berisi angka" };
  if (s.length < 10) return { error: "Nomor HP minimal 10 digit" };
  if (s.length > 15) return { error: "Nomor HP maksimal 15 digit" };
  return { value: s };
}

// Mengembalikan pesan kesalahan, atau null bila password valid.
export function validasiPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Password minimal ${PASSWORD_MIN} karakter`;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return `Password terlalu panjang (maksimal ${PASSWORD_MAX_BYTES} karakter)`;
  }
  return null;
}
