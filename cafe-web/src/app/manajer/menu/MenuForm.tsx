"use client";

// FILE INI: Menampilkan formulir untuk menambah dan mengubah menu.
// Isian formulir: nama, kategori, deskripsi, dan harga jual.

import Link from "next/link";
import { useActionState } from "react";
import { simpanMenuAction } from "./actions";

type Props = {
  // Data awal formulir. Menu baru memakai isian kosong, menu lama memakai data yang sudah ada.
  awal: { nama: string; kategori: string; deskripsi: string; hargaJual: string };
  // ID hanya digunakan saat mengubah menu.
  id?: number;
  // Daftar pilihan kategori dari tabel master.
  kategoriOpsi: string[];
};

export default function MenuForm({ awal, id, kategoriOpsi }: Props) {
  // state menyimpan hasil dari proses Simpan, sedangkan pending menandakan proses masih berjalan.
  const [state, formAction, pending] = useActionState(simpanMenuAction, undefined);

  // Gunakan isian sebelumnya jika terjadi kesalahan, supaya pengguna tidak perlu mengetik ulang.
  const nilai = state?.values ?? awal;
  const errors = state?.errors ?? {};

  // Mengatur tampilan kotak input. Jika ada kesalahan, garis kotak dibuat lebih tebal.
  const kotak = (salah?: string) =>
    "w-full rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-black " +
    (salah ? "border-2 border-black" : "border border-neutral-800");

  return (
    <form action={formAction} className="w-full max-w-lg space-y-5 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">{id ? "Ubah Menu" : "Tambah Menu"}</h2>

      {state?.message && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}

      {/* ID disimpan secara tersembunyi agar server tahu menu mana yang sedang diubah. */}
      {id && <input type="hidden" name="id" value={id} />}

      <div>
        <label htmlFor="nama" className="mb-1 block text-xs font-semibold">Nama menu</label>
        <input id="nama" name="nama" defaultValue={nilai.nama} autoFocus className={kotak(errors.nama) + " h-10"} />
        {errors.nama && <p className="mt-1 text-xs font-semibold">{errors.nama}</p>}
      </div>

      <div>
        <label htmlFor="kategori" className="mb-1 block text-xs font-semibold">Kategori</label>
        {/* Menampilkan pilihan kategori dari tabel master.
            Kategori lama di luar daftar tetap ditampilkan agar tidak hilang saat menu disimpan. */}
        <select id="kategori" name="kategori" defaultValue={nilai.kategori} className={kotak(errors.kategori) + " h-10 bg-white"}>
          <option value="">(tanpa kategori)</option>
          {[...kategoriOpsi, ...(nilai.kategori && !kategoriOpsi.includes(nilai.kategori) ? [nilai.kategori] : [])].map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        {errors.kategori && <p className="mt-1 text-xs font-semibold">{errors.kategori}</p>}
      </div>

      <div>
        <label htmlFor="deskripsi" className="mb-1 block text-xs font-semibold">Deskripsi singkat (boleh kosong)</label>
        <textarea id="deskripsi" name="deskripsi" rows={3} defaultValue={nilai.deskripsi} className={kotak(errors.deskripsi) + " py-2"} />
        {errors.deskripsi && <p className="mt-1 text-xs font-semibold">{errors.deskripsi}</p>}
      </div>

      <div>
        <label htmlFor="hargaJual" className="mb-1 block text-xs font-semibold">Harga jual (Rp)</label>
        <input id="hargaJual" name="hargaJual" inputMode="decimal" placeholder="25000" defaultValue={nilai.hargaJual} className={kotak(errors.hargaJual) + " h-10"} />
        <p className="mt-1 text-xs text-neutral-600">Tulis angka saja tanpa titik ribuan. Contoh: 25000</p>
        {errors.hargaJual && <p className="mt-1 text-xs font-semibold">{errors.hargaJual}</p>}
      </div>

      <div className="flex gap-3 pt-2">
        <Link href="/manajer/menu" className="flex h-11 items-center justify-center rounded-lg border border-neutral-800 px-6 text-sm font-semibold">
          Batal
        </Link>
        <button type="submit" disabled={pending} className="h-11 flex-1 rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400">
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </form>
  );
}