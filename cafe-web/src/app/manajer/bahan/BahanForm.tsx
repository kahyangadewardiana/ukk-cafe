"use client";

// FILE INI: tampilan formulir bahan. Dipakai untuk TAMBAH dan UBAH (satu formulir, dua kegunaan).
// Isian: nama bahan, satuan dasar, batas minimum (sesuai wireframe W10).

import Link from "next/link";
import { useActionState } from "react";
import { simpanBahanAction } from "./actions";

type Props = {
  // Isi awal kolom. Untuk TAMBAH: kosong. Untuk UBAH: data bahan yang sedang dibuka.
  awal: { nama: string; satuanDasar: string; stokMinimum: string };
  // Hanya ada kalau sedang UBAH. Ini nomor bahan yang diubah.
  id?: number;
  // true kalau satuan dasar tidak boleh diganti (bahan sudah dipakai di resep atau stok masuk).
  satuanTerkunci?: boolean;
};

export default function BahanForm({ awal, id, satuanTerkunci = false }: Props) {
  // state   = jawaban terakhir dari tombol Simpan (pesan salah, atau isian yang tadi diketik)
  // pending = true saat sedang menyimpan
  const [state, formAction, pending] = useActionState(simpanBahanAction, undefined);

  // Kalau tadi ada kesalahan, tampilkan lagi isian yang tadi diketik supaya tidak capek mengetik ulang.
  const nilai = state?.values ?? awal;
  const errors = state?.errors ?? {};

  return (
    <form action={formAction} className="w-full max-w-lg space-y-5 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">{id ? "Ubah Bahan" : "Tambah Bahan"}</h2>

      {/* Pesan umum (misalnya bahan tidak ditemukan) */}
      {state?.message && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}

      {/* "id" disembunyikan. Tugasnya memberi tahu server: "ini UBAH bahan nomor sekian". */}
      {id && <input type="hidden" name="id" value={id} />}

      {/* NAMA BAHAN */}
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

      {/* SATUAN DASAR */}
      <div>
        <label htmlFor="satuanDasar" className="mb-1 block text-xs font-semibold">
          Satuan dasar
        </label>
        {/* Kalau terkunci, kotak pilihan dimatikan. Kotak yang mati tidak ikut terkirim,
            jadi nilainya kita kirim lewat kolom tersembunyi di bawahnya. */}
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

      {/* BATAS MINIMUM */}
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
