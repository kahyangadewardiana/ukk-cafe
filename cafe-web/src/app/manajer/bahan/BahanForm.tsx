"use client";

// Komponen formulir untuk menambah dan mengubah data bahan.

import Link from "next/link";
import { useActionState } from "react";
import { simpanBahanAction } from "./actions";

type Props = {
  // Data awal formulir dan pengaturan satuan bahan.
  awal: { nama: string; satuanDasar: string; stokMinimum: string };
  id?: number;
  satuanTerkunci?: boolean;
};

export default function BahanForm({ awal, id, satuanTerkunci = false }: Props) {
  // Mengelola hasil penyimpanan dan status proses formulir.
  const [state, formAction, pending] = useActionState(simpanBahanAction, undefined);

  // Menggunakan kembali isian sebelumnya jika validasi gagal.
  const nilai = state?.values ?? awal;
  const errors = state?.errors ?? {};

  // Menampilkan formulir tambah atau ubah bahan.
  return (
    <form action={formAction} className="w-full max-w-lg space-y-5 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">{id ? "Ubah Bahan" : "Tambah Bahan"}</h2>

      {/* Menampilkan pesan kesalahan umum. */}
      {state?.message && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}

      {/* Mengirim ID bahan jika sedang melakukan perubahan data. */}
      {id && <input type="hidden" name="id" value={id} />}

      {/* Input nama bahan beserta pesan validasinya. */}
      <div>
        <label htmlFor="nama" className="mb-1 block text-xs font-semibold">
          Nama bahan
        </label>
        <input
          id="nama"
          name="nama"
          defaultValue={nilai.nama}
          autoFocus
          className={
            "h-10 w-full rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-black " +
            (errors.nama ? "border-2 border-black" : "border border-neutral-800")
          }
        />
        {errors.nama && <p className="mt-1 text-xs font-semibold">{errors.nama}</p>}
      </div>

      {/* Pilihan satuan dasar bahan. */}
      <div>
        <label htmlFor="satuanDasar" className="mb-1 block text-xs font-semibold">
          Satuan dasar
        </label>
        {/* Mengunci pilihan satuan dan tetap mengirim nilainya jika tidak boleh diubah. */}
        <select
          id="satuanDasar"
          name={satuanTerkunci ? undefined : "satuanDasar"}
          defaultValue={nilai.satuanDasar || "g"}
          disabled={satuanTerkunci}
          className="h-10 w-full rounded-lg border border-neutral-800 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-black disabled:bg-neutral-200"
        >
          <option value="g">g (gram)</option>
          <option value="ml">ml (mililiter)</option>
          <option value="pcs">pcs (buah)</option>
        </select>
        {satuanTerkunci && <input type="hidden" name="satuanDasar" value={nilai.satuanDasar} />}
        {satuanTerkunci && (
          <p className="mt-1 text-xs text-neutral-600">
            Tidak dapat diubah karena bahan ini sudah dipakai di resep atau stok masuk.
          </p>
        )}
        {errors.satuanDasar && <p className="mt-1 text-xs font-semibold">{errors.satuanDasar}</p>}
      </div>

      {/* Input batas minimum stok beserta pesan validasinya. */}
      <div>
        <label htmlFor="stokMinimum" className="mb-1 block text-xs font-semibold">
          Batas minimum stok
        </label>
        <input
          id="stokMinimum"
          name="stokMinimum"
          inputMode="decimal"
          defaultValue={nilai.stokMinimum}
          placeholder="0"
          className={
            "h-10 w-full rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-black " +
            (errors.stokMinimum ? "border-2 border-black" : "border border-neutral-800")
          }
        />
        <p className="mt-1 text-xs text-neutral-600">
          Dalam satuan dasar bahan. Bahan disebut menipis bila stoknya sama dengan atau kurang dari angka ini.
        </p>
        {errors.stokMinimum && <p className="mt-1 text-xs font-semibold">{errors.stokMinimum}</p>}
      </div>

      {/* Tombol untuk membatalkan atau menyimpan perubahan. */}
      <div className="flex gap-3 pt-2">
        <Link
          href="/manajer/bahan"
          className="flex h-11 items-center justify-center rounded-lg border border-neutral-800 px-6 text-sm font-semibold"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="h-11 flex-1 rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400"
        >
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </form>
  );
}