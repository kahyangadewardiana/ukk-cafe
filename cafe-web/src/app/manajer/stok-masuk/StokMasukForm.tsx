"use client";

// FILE INI: Formulir untuk mencatat stok bahan yang masuk.

import { useActionState, useState } from "react";
import { catatStokMasukAction } from "./actions";

type Props = {
  bahan: { id: number; nama: string; satuan: string }[];
  bahanAwal: string; // ID bahan yang dipilih secara otomatis.
  tanggalAwal: string; // Tanggal hari ini.
};

export default function StokMasukForm({ bahan, bahanAwal, tanggalAwal }: Props) {
  // Mengelola proses penyimpanan dan hasil dari server.
  const [state, formAction, pending] = useActionState(catatStokMasukAction, undefined);

  // Menyimpan bahan yang sedang dipilih.
  const [dipilih, setDipilih] = useState(bahanAwal);
  const satuan = bahan.find((b) => String(b.id) === dipilih)?.satuan ?? "";

  // Mengambil pesan kesalahan dari hasil validasi.
  const errors = state?.errors ?? {};

  // Mengatur tampilan input berdasarkan ada atau tidaknya kesalahan.
  const kotak = (salah?: string) =>
    "h-10 w-full rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-black " +
    (salah ? "border-2 border-black" : "border border-neutral-800");

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">Catat Stok Masuk</h2>

      {/* Menampilkan pesan umum jika terjadi kesalahan. */}
      {state?.message && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}

      {/* Menampilkan pesan jika stok berhasil dicatat. */}
      {state?.sukses && (
        <div role="status" className="border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">
          {state.sukses}
        </div>
      )}

      {/* Pilihan bahan yang akan ditambahkan stoknya. */}
      <div>
        <label htmlFor="bahanId" className="mb-1 block text-xs font-semibold">Bahan</label>
        <select
          id="bahanId"
          name="bahanId"
          value={dipilih}
          onChange={(e) => setDipilih(e.target.value)}
          className={kotak(errors.bahanId) + " bg-white"}
        >
          <option value="">- pilih bahan -</option>
          {bahan.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nama}
            </option>
          ))}
        </select>
        {errors.bahanId && <p className="mt-1 text-xs font-semibold">{errors.bahanId}</p>}
      </div>

      {/* Jumlah stok yang akan ditambahkan beserta satuannya. */}
      <div>
        <label htmlFor="jumlah" className="mb-1 block text-xs font-semibold">Jumlah (satuan dasar bahan)</label>
        <div className="flex items-center gap-2">
          <input
            id="jumlah"
            name="jumlah"
            inputMode="decimal"
            defaultValue={state?.values?.jumlah ?? ""}
            className={kotak(errors.jumlah)}
          />
          <span className="w-10 text-sm font-semibold">{satuan}</span>
        </div>
        {errors.jumlah && <p className="mt-1 text-xs font-semibold">{errors.jumlah}</p>}
      </div>

      {/* Tanggal pembelian bahan. */}
      <div>
        <label htmlFor="tanggal" className="mb-1 block text-xs font-semibold">Tanggal pembelian</label>
        {/* Membatasi tanggal agar tidak bisa memilih hari setelah hari ini. */}
        <input
          id="tanggal"
          name="tanggal"
          type="date"
          max={tanggalAwal}
          defaultValue={state?.values?.tanggal ?? tanggalAwal}
          className={kotak(errors.tanggal)}
        />
        {errors.tanggal && <p className="mt-1 text-xs font-semibold">{errors.tanggal}</p>}
      </div>

      {/* Tombol untuk menyimpan catatan stok masuk. */}
      <button type="submit" disabled={pending} className="h-12 w-full rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400">
        {pending ? "Menyimpan..." : "Catat Stok Masuk"}
      </button>
      <p className="text-xs text-neutral-600">Stok bahan bertambah sebesar jumlah ini.</p>
    </form>
  );
}