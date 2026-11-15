"use client";

// FILE INI: formulir "Catat Stok Masuk" (kolom kiri halaman Stok Masuk, wireframe W13).

import { useActionState, useState } from "react";
import { catatStokMasukAction } from "./actions";

type Props = {
  bahan: { id: number; nama: string; satuan: string }[];
  bahanAwal: string; // nomor bahan yang sudah terpilih dari awal ("" kalau belum ada)
  tanggalAwal: string; // tanggal hari ini, bentuk 2026-11-10
};

export default function StokMasukForm({ bahan, bahanAwal, tanggalAwal }: Props) {
  const [state, formAction, pending] = useActionState(catatStokMasukAction, undefined);

  // Bahan yang dipilih disimpan di sini supaya kita tahu satuannya (g / ml / pcs) untuk ditulis di samping jumlah.
  const [dipilih, setDipilih] = useState(bahanAwal);
  const satuan = bahan.find((b) => String(b.id) === dipilih)?.satuan ?? "";

  const errors = state?.errors ?? {};
  const kotak = (salah?: string) =>
    "h-10 w-full rounded-lg px-3 text-sm outline-none focus:ring-2 focus:ring-black " +
    (salah ? "border-2 border-black" : "border border-neutral-800");

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">Catat Stok Masuk</h2>

      {state?.message && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}
      {state?.sukses && (
        <div role="status" className="border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">
          {state.sukses}
        </div>
      )}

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

      <div>
        <label htmlFor="tanggal" className="mb-1 block text-xs font-semibold">Tanggal pembelian</label>
        {/* "max" = tidak bisa memilih tanggal besok dst. (server juga memeriksa, jadi aman). */}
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

      <button type="submit" disabled={pending} className="h-12 w-full rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400">
        {pending ? "Menyimpan..." : "Catat Stok Masuk"}
      </button>
      <p className="text-xs text-neutral-600">Stok bahan bertambah sebesar jumlah ini.</p>
    </form>
  );
}
