"use client";

// Formulir untuk mengatur bahan dan takaran resep menu.
// HPP dan margin dihitung otomatis saat isian berubah.

import { useActionState, useState } from "react";
import { simpanResepAction } from "../actions";

// Data bahan yang tersedia.
type OpsiBahan = { id: number; nama: string; satuan: string; harga: string | null };
type Baris = { kunci: number; bahanId: string; jumlah: string };

// Data yang diterima oleh formulir.
type Props = {
  menuId: number;
  namaMenu: string;
  hargaJual: string;
  bahan: OpsiBahan[];
  awal: { bahanId: string; jumlah: string }[];
};

// Mengubah angka menjadi format Rupiah untuk tampilan.
const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

export default function ResepForm({ menuId, namaMenu, hargaJual, bahan, awal }: Props) {
  // Mengelola hasil penyimpanan resep.
  const [state, formAction, pending] = useActionState(simpanResepAction, undefined);

  // Menyimpan daftar bahan dan takaran yang diisi.
  const [baris, setBaris] = useState<Baris[]>(
    awal.length > 0 ? awal.map((a, i) => ({ kunci: i, ...a })) : [{ kunci: 0, bahanId: "", jumlah: "" }],
  );
  const [kunciBerikut, setKunciBerikut] = useState(awal.length > 0 ? awal.length : 1);

  // Mengubah data pada baris tertentu.
  const ubah = (kunci: number, perubahan: Partial<Baris>) =>
    setBaris((lama) => lama.map((b) => (b.kunci === kunci ? { ...b, ...perubahan } : b)));
  // Menambahkan baris bahan baru.
  const tambah = () => {
    setBaris((lama) => [...lama, { kunci: kunciBerikut, bahanId: "", jumlah: "" }]);
    setKunciBerikut((k) => k + 1);
  };
  // Menghapus baris bahan yang dipilih.
  const hapus = (kunci: number) => setBaris((lama) => lama.filter((b) => b.kunci !== kunci));

  // Menghitung HPP sementara untuk ditampilkan pada formulir.
  // Jika data belum lengkap atau bahan belum memiliki harga, HPP ditampilkan "-".
  let hpp: number | null = 0;
  for (const b of baris) {
    const info = bahan.find((x) => String(x.id) === b.bahanId);
    const takaran = Number(b.jumlah.replace(",", "."));
    if (!info || info.harga === null || !(takaran > 0)) {
      hpp = null;
      break;
    }
    hpp += takaran * Number(info.harga);
  }
  // Menghitung margin dari harga jual dikurangi HPP.
  const margin = hpp === null ? null : Number(hargaJual) - hpp;

  return (
    <form action={formAction} className="rounded-xl border border-neutral-800 p-6">
      <h2 className="mb-4 text-lg font-bold">Resep: {namaMenu}</h2>
      <input type="hidden" name="menuId" value={menuId} />

      {/* Tampilkan pesan hasil penyimpanan. */}
      {state?.message && (
        <div role="alert" className="mb-4 border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.message}
        </div>
      )}
      {state?.sukses && (
        <div role="status" className="mb-4 border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">
          {state.sukses}
        </div>
      )}

      {/* Judul kolom daftar bahan. */}
      <div className="mb-2 grid grid-cols-[1fr_140px_110px_44px] gap-3 bg-neutral-200 px-3 py-2 text-xs font-bold">
        <span>Bahan</span>
        <span>Takaran (1 porsi)</span>
        <span>Satuan dasar</span>
        <span />
      </div>

      {/* Tampilkan setiap baris bahan dalam resep. */}
      {baris.map((b, i) => {
        const info = bahan.find((x) => String(x.id) === b.bahanId);
        const salah = state?.errorsBaris?.[i]; // Ambil pesan kesalahan pada baris ini.
        return (
          <div key={b.kunci} className="mb-3">
            <div className="grid grid-cols-[1fr_140px_110px_44px] items-center gap-3 px-3">
              <select
                name="bahanId"
                value={b.bahanId}
                onChange={(e) => ubah(b.kunci, { bahanId: e.target.value })}
                className="h-10 rounded-lg border border-neutral-800 bg-white px-3 text-sm"
              >
                <option value="">- pilih bahan -</option>
                {bahan.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nama}
                  </option>
                ))}
              </select>
              <input
                name="jumlah"
                inputMode="decimal"
                value={b.jumlah}
                onChange={(e) => ubah(b.kunci, { jumlah: e.target.value })}
                className="h-10 rounded-lg border border-neutral-800 px-3 text-sm"
              />
              {/* Tampilkan satuan sesuai bahan yang dipilih. */}
              <div className="flex h-10 items-center rounded-lg border border-neutral-300 bg-neutral-200 px-3 text-sm text-neutral-700">
                {info?.satuan ?? "-"}
              </div>
              <button
                type="button"
                onClick={() => hapus(b.kunci)}
                aria-label="Hapus baris"
                className="h-10 rounded-lg border border-neutral-800 text-sm font-bold hover:bg-neutral-100"
              >
                ✕
              </button>
            </div>
            {(salah?.bahanId || salah?.jumlah) && (
              <p className="mt-1 px-3 text-xs font-semibold">{[salah.bahanId, salah.jumlah].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        );
      })}

      {/* Tombol untuk menambahkan bahan. */}
      <button type="button" onClick={tambah} className="ml-3 mt-1 h-10 rounded-lg border border-neutral-800 px-4 text-sm font-semibold hover:bg-neutral-100">
        + Tambah Bahan
      </button>

      {/* Tampilkan hasil perhitungan HPP dan margin. */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-neutral-300 bg-neutral-100 p-4">
          <p className="text-xs font-semibold text-neutral-600">HPP</p>
          <p className="text-xl font-bold">{hpp === null ? "-" : rupiah(hpp)}</p>
        </div>
        <div className="rounded-xl border border-neutral-300 bg-neutral-100 p-4">
          <p className="text-xs font-semibold text-neutral-600">Margin (harga jual − HPP)</p>
          <p className="text-xl font-bold">{margin === null ? "-" : rupiah(margin)}</p>
        </div>
      </div>
      {hpp === null && (
        <p className="mt-2 text-xs text-neutral-600">
          HPP tampil &quot;-&quot; kalau ada baris yang belum lengkap atau ada bahan yang belum punya harga (harga datang dari Supplier).
        </p>
      )}

      {/* Informasi satuan dan tombol simpan resep. */}
      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs text-neutral-600">Satuan dasar bahan: g, ml, atau pcs</p>
        <button type="submit" disabled={pending} className="h-11 rounded-lg bg-black px-8 text-sm font-semibold text-white disabled:bg-neutral-400">
          {pending ? "Menyimpan..." : "Simpan Resep"}
        </button>
      </div>
    </form>
  );
}