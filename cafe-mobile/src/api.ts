// FILE INI: semua pembicaraan antara APK dan SERVER (REST API). Layar tidak boleh memanggil fetch sendiri.
//
// Setiap pintu memakai tiket login (token) yang dikirim lewat header:  Authorization: Bearer <token>
// Token hanya disimpan di ingatan (variabel). Ditutup aplikasi = harus masuk lagi. Itu sengaja, supaya sederhana.
//
// Kalau server menjawab salah, kita melempar ApiError yang berisi pesan dari server.
// Kalau server tidak terjangkau sama sekali, ApiError dengan status 0.

import { ALAMAT_SERVER_BAWAAN, BATAS_WAKTU_MS } from "./config";

// ---------------------------------------------------------------- BENTUK DATA (sama dengan jawaban server)
export type StatusMenu = "TERSEDIA" | "HABIS" | "NONAKTIF" | "BELUM_ADA_RESEP";
export type MenuApi = { id: number; nama: string; kategori: string | null; harga: string; status: StatusMenu };

export type StatusPesanan = "BARU" | "DIPROSES" | "SELESAI" | "DIBATALKAN";
export type Metode = "TUNAI" | "QRIS";

export type RingkasanPesanan = {
  id: number;
  nomorPesanan: string;
  status: StatusPesanan;
  nomorMeja: number;
  metodePembayaran: Metode;
  total: string;
  dibuatPada: string; // tanggal ISO
};
export type ItemStruk = { nama: string; jumlah: number; hargaSatuan: string; subtotalItem: string };
export type DetailPesanan = RingkasanPesanan & {
  struk: { items: ItemStruk[]; subtotal: string; biayaLayanan: string; pajak: string; total: string };
};

export type Pengguna = { id: number; nomorTelepon: string; nama: string | null; role: string; wajibGantiPassword: boolean };
export type BahanKurang = { nama: string; satuan: string; dibutuhkan: string; tersedia: string };

// ---------------------------------------------------------------- GALAT
export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>; // pesan per kolom (kalau ada)
  kode?: string;
  kekurangan?: BahanKurang[];
  constructor(status: number, pesan: string, tambahan: { errors?: Record<string, string>; kode?: string; kekurangan?: BahanKurang[] } = {}) {
    super(pesan);
    this.status = status;
    this.errors = tambahan.errors;
    this.kode = tambahan.kode;
    this.kekurangan = tambahan.kekurangan;
  }
}

// Ambil tulisan pesan dari galat apa pun, untuk ditampilkan ke Pelanggan.
export const pesanGalat = (e: unknown): string => (e instanceof Error ? e.message : "Terjadi kesalahan tak terduga");

// ---------------------------------------------------------------- KEADAAN (alamat, tiket, penjaga)
let alamat = ALAMAT_SERVER_BAWAAN;
let token: string | null = null;
let penjaga: { sesiHabis: () => void; wajibGanti: () => void } | null = null;

export const aturAlamat = (a: string): void => { alamat = a.replace(/\/+$/, ""); };
export const ambilAlamat = (): string => alamat;
export const aturToken = (t: string | null): void => { token = t; };
// App.tsx mendaftarkan dua hal: apa yang terjadi bila tiket ditolak (401), dan bila wajib ganti password (403).
export const pasangPenjaga = (p: typeof penjaga): void => { penjaga = p; };

// ---------------------------------------------------------------- SATU PINTU UNTUK SEMUA PANGGILAN
async function panggil<T>(metode: "GET" | "POST", jalur: string, body?: unknown, pakaiToken = true): Promise<T> {
  const pengendali = new AbortController();
  const waktu = setTimeout(() => pengendali.abort(), BATAS_WAKTU_MS);
  let respons: Response;
  try {
    respons = await fetch(alamat + jalur, {
      method: metode,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(pakaiToken && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: pengendali.signal,
    });
  } catch {
    // Alamat salah, tidak ada jaringan, server mati, atau terlalu lama.
    throw new ApiError(0, `Tidak dapat terhubung ke server (${alamat}). Periksa alamat server dan jaringan.`);
  } finally {
    clearTimeout(waktu);
  }

  const teks = await respons.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = teks === "" ? null : (JSON.parse(teks) as Record<string, unknown>);
  } catch {
    json = null; // bukan JSON
  }

  if (!respons.ok) {
    const kode = (json?.kode ?? json?.code) as string | undefined;
    // Tiket ditolak saat kita memang membawa tiket = sesi habis. (Salah password saat login TIDAK termasuk.)
    if (respons.status === 401 && pakaiToken && token) penjaga?.sesiHabis();
    if (respons.status === 403 && kode === "PASSWORD_CHANGE_REQUIRED") penjaga?.wajibGanti();
    throw new ApiError(respons.status, typeof json?.message === "string" ? json.message : `Server menjawab ${respons.status}`, {
      errors: json?.errors as Record<string, string> | undefined,
      kode,
      kekurangan: json?.kekurangan as BahanKurang[] | undefined,
    });
  }
  if (json === null) throw new ApiError(respons.status, "Jawaban server tidak dikenali");
  return json as T;
}

// ---------------------------------------------------------------- PINTU-PINTU (butir 12, 13, 14)
export async function daftar(nomorTelepon: string, password: string): Promise<void> {
  await panggil("POST", "/api/auth/register", { nomorTelepon, password }, false);
}

export async function masuk(nomorTelepon: string, password: string): Promise<Pengguna> {
  const j = await panggil<{ token: string; user: Pengguna }>("POST", "/api/auth/login", { nomorTelepon, password }, false);
  token = j.token;
  return j.user;
}

export async function gantiPassword(passwordBaru: string): Promise<void> {
  await panggil("POST", "/api/auth/ganti-password", { passwordBaru });
}

export async function ambilMenu(): Promise<MenuApi[]> {
  return (await panggil<{ menu: MenuApi[] }>("GET", "/api/menu")).menu;
}

export async function buatPesanan(masukan: {
  nomorMeja: number;
  metode: Metode;
  items: { menuId: number; jumlah: number }[];
}): Promise<{ id: number; nomorPesanan: string }> {
  return panggil("POST", "/api/pesanan", masukan);
}

export async function daftarPesanan(): Promise<RingkasanPesanan[]> {
  return (await panggil<{ pesanan: RingkasanPesanan[] }>("GET", "/api/pesanan")).pesanan;
}

export async function detailPesanan(id: number): Promise<DetailPesanan> {
  return (await panggil<{ pesanan: DetailPesanan }>("GET", `/api/pesanan/${id}`)).pesanan;
}

// Uji alamat server SEBELUM disimpan. Server yang hidup akan menjawab 401 (belum login) ke pintu ini.
// Jawaban apa pun dari server = terhubung. Hanya "tidak ada jawaban" yang dianggap gagal.
export async function ujiKoneksi(alamatUji: string): Promise<string> {
  const pengendali = new AbortController();
  const waktu = setTimeout(() => pengendali.abort(), BATAS_WAKTU_MS);
  try {
    const r = await fetch(alamatUji.replace(/\/+$/, "") + "/api/auth/me", { signal: pengendali.signal });
    return r.status === 401 || r.ok ? "Terhubung ke server." : `Server menjawab ${r.status}. Pastikan alamatnya benar.`;
  } catch {
    return "Tidak dapat terhubung. Periksa alamat, Wi-Fi yang sama, dan server menyala.";
  } finally {
    clearTimeout(waktu);
  }
}
