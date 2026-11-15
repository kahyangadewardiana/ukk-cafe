"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KATEGORI_SARAN } from "@/lib/menu";
import { simpanMenuAction } from "./actions";

type Props = {
  // Isi awal kolom. TAMBAH: kosong. UBAH: data menu yang sedang dibuka.
  awal: { nama: string; kategori: string; deskripsi: string; hargaJual: string };
  // Hanya ada kalau sedang UBAH.
  id?: number;
};

export default function MenuForm({ awal, id }: Props) {
  // state = jawaban terakhir dari tombol Simpan (pesan salah + isian tadi). pending = sedang menyimpan.
  const [state, formAction, pending] = useActionState(simpanMenuAction, undefined);

  // Kalau tadi salah, isi lagi kolom dengan ketikan tadi supaya tidak capek mengetik ulang.
  const nilai = state?.values ?? awal;
  const errors = state?.errors ?? {};

  // Gaya kotak: kalau ada salah, garisnya ditebalkan.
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

      {/* "id" disembunyikan: memberi tahu server "ini UBAH menu nomor sekian". */}
      {id && <input type="hidden" name="id" value={id} />}

      <div>
        <label htmlFor="nama" className="mb-1 block text-xs font-semibold">Nama menu</label>
        <input id="nama" name="nama" defaultValue={nilai.nama} autoFocus className={kotak(errors.nama) + " h-10"} />
        {errors.nama && <p className="mt-1 text-xs font-semibold">{errors.nama}</p>}
      </div>

      <div>
        <label htmlFor="kategori" className="mb-1 block text-xs font-semibold">Kategori (boleh kosong)</label>
        {/* "list" + datalist = kotak isian dengan saran. Boleh pilih saran, boleh ketik sendiri. */}
        <input id="kategori" name="kategori" list="saran-kategori" defaultValue={nilai.kategori} className={kotak(errors.kategori) + " h-10"} />
        <datalist id="saran-kategori">
          {KATEGORI_SARAN.map((k) => (
            <option key={k} value={k} />
          ))}
        </datalist>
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