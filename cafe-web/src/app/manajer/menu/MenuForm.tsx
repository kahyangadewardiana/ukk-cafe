"use client";

// Formulir untuk menambah dan mengubah data menu.

import Link from "next/link";
import { useActionState } from "react";
import { KATEGORI_SARAN } from "@/lib/menu";
import { simpanMenuAction } from "./actions";

type Props = {
  // Data awal yang ditampilkan pada formulir.
  awal: { nama: string; kategori: string; deskripsi: string; hargaJual: string };
  // ID menu jika sedang mengubah data.
  id?: number;
};

export default function MenuForm({ awal, id }: Props) {
  // Mengelola hasil penyimpanan dan status proses formulir.
  const [state, formAction, pending] = useActionState(simpanMenuAction, undefined);

  // Gunakan kembali isian sebelumnya jika validasi gagal.
  const nilai = state?.values ?? awal;
  const errors = state?.errors ?? {};

  // Mengatur tampilan input berdasarkan status validasi.
  const kotak = (salah?: string) =>
    "w-full rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-black " +
    (salah ? "border-2 border-black" : "border border-neutral-800");

  return (
    <form action={formAction} className="w-full max-w-lg space-y-5 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">{id ? "Ubah Menu" : "Tambah Menu"}</h2>

      {/* Tampilkan pesan jika penyimpanan gagal. */}
      {state?.message && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}

      {/* Kirim ID menu jika sedang mengubah data. */}
      {id && <input type="hidden" name="id" value={id} />}

      {/* Input nama menu. */}
      <div>
        <label htmlFor="nama" className="mb-1 block text-xs font-semibold">Nama menu</label>
        <input id="nama" name="nama" defaultValue={nilai.nama} autoFocus className={kotak(errors.nama) + " h-10"} />
        {errors.nama && <p className="mt-1 text-xs font-semibold">{errors.nama}</p>}
      </div>

      {/* Input kategori dengan pilihan saran. */}
      <div>
        <label htmlFor="kategori" className="mb-1 block text-xs font-semibold">Kategori (boleh kosong)</label>
        <input id="kategori" name="kategori" list="saran-kategori" defaultValue={nilai.kategori} className={kotak(errors.kategori) + " h-10"} />
        <datalist id="saran-kategori">
          {KATEGORI_SARAN.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
        {errors.kategori && <p className="mt-1 text-xs font-semibold">{errors.kategori}</p>}
      </div>

      {/* Input deskripsi singkat menu. */}
      <div>
        <label htmlFor="deskripsi" className="mb-1 block text-xs font-semibold">Deskripsi singkat (boleh kosong)</label>
        <textarea id="deskripsi" name="deskripsi" rows={3} defaultValue={nilai.deskripsi} className={kotak(errors.deskripsi) + " py-2"} />
        {errors.deskripsi && <p className="mt-1 text-xs font-semibold">{errors.deskripsi}</p>}
      </div>

      {/* Input harga jual menu. */}
      <div>
        <label htmlFor="hargaJual" className="mb-1 block text-xs font-semibold">Harga jual (Rp)</label>
        <input id="hargaJual" name="hargaJual" inputMode="decimal" placeholder="25000" defaultValue={nilai.hargaJual} className={kotak(errors.hargaJual) + " h-10"} />
        <p className="mt-1 text-xs text-neutral-600">Tulis angka saja tanpa titik ribuan. Contoh: 25000</p>
        {errors.hargaJual && <p className="mt-1 text-xs font-semibold">{errors.hargaJual}</p>}
      </div>

      {/* Tombol batal dan simpan. */}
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