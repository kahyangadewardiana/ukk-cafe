"use client";

// Formulir untuk membuat pesanan.
// Bagian kiri untuk memilih menu, bagian kanan untuk melihat ringkasan pesanan.
// Perhitungan biaya menggunakan rumus yang sama dengan proses di server.

import { useActionState, useState } from "react";
import { hitungBiaya } from "@/lib/pesanan";
import { LABEL_STATUS, type StatusMenu } from "@/lib/menu-status";
import { formatSen, parseSkala, SKALA_UANG } from "@/lib/uang";
import { buatPesananKasirAction } from "../pesanan/actions";

type MenuPilihan = { id: number; nama: string; kategori: string | null; harga: string; status: StatusMenu };

export default function BuatPesananForm({ menus }: { menus: MenuPilihan[] }) {
  // Mengelola proses pembuatan pesanan.
  const [state, formAction, pending] = useActionState(buatPesananKasirAction, undefined);

  // Menyimpan jumlah porsi setiap menu yang dipilih.
  const [jumlah, setJumlah] = useState<Record<number, number>>({});
  const [meja, setMeja] = useState("");
  const [metode, setMetode] = useState("TUNAI");
  const [cari, setCari] = useState("");
  const [tab, setTab] = useState(""); // Kategori yang sedang dipilih.

  // Mengambil daftar kategori dan memfilter menu berdasarkan pencarian serta kategori.
  const kategori = [...new Set(menus.map((m) => m.kategori).filter((k): k is string => !!k))];
  const tampil = menus.filter(
    (m) => m.nama.toLowerCase().includes(cari.trim().toLowerCase()) && (tab === "" || m.kategori === tab),
  );

  // Menambah atau mengurangi jumlah porsi menu.
  const ubah = (id: number, selisih: number) =>
    setJumlah((lama) => {
      const baru = Math.max(0, (lama[id] ?? 0) + selisih);
      const salinan = { ...lama };
      if (baru === 0) delete salinan[id];
      else salinan[id] = baru;
      return salinan;
    });

  // Mengambil menu yang dipilih dan menghitung total biaya.
  const dipilih = menus.filter((m) => (jumlah[m.id] ?? 0) > 0);
  const subtotal = dipilih.reduce((s, m) => s + parseSkala(m.harga, SKALA_UANG) * BigInt(jumlah[m.id]), 0n);
  const biaya = hitungBiaya(subtotal);

  // Mengambil pesan kesalahan dari server.
  const errors = state?.errors ?? {};

  return (
    <form action={formAction} className="flex items-start gap-6">
      {/* ===================== BAGIAN KIRI: PILIH MENU ===================== */}
      <section className="flex-1">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {/* Kolom pencarian dan pilihan kategori. */}
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari menu"
            aria-label="Cari menu"
            className="h-10 w-64 rounded-lg border border-neutral-800 px-3 text-sm"
          />
          <div className="flex gap-2">
            {["", ...kategori].map((k) => (
              <button
                key={k || "semua"}
                type="button"
                onClick={() => setTab(k)}
                className={"h-10 rounded-lg border px-4 text-sm font-semibold " + (tab === k ? "border-black bg-black text-white" : "border-neutral-800 bg-white")}
              >
                {k === "" ? "Semua" : k}
              </button>
            ))}
          </div>
        </div>

        {/* Menampilkan daftar menu yang sesuai dengan pencarian. */}
        <div className="grid grid-cols-3 gap-4">
          {tampil.map((m) => {
            const bisa = m.status === "TERSEDIA"; // Hanya menu tersedia yang bisa dipesan.
            const q = jumlah[m.id] ?? 0;
            return (
              <div key={m.id} className={"rounded-xl border p-3 " + (bisa ? "border-neutral-300 bg-white" : "border-neutral-300 bg-neutral-100")}>
                <div className="flex gap-3">
                  <div className="h-16 w-16 shrink-0 bg-neutral-300" /> {/* Tempat gambar menu. */}
                  <div className="min-w-0">
                    <p className={"truncate text-sm font-bold " + (bisa ? "" : "text-neutral-500")}>{m.nama}</p>
                    <p className="text-xs text-neutral-600">{m.kategori ?? "-"}</p>
                    <p className={"text-sm font-semibold " + (bisa ? "" : "text-neutral-500")}>{formatSen(parseSkala(m.harga, SKALA_UANG))}</p>
                    {!bisa && (
                      <span className="mt-1 inline-block border border-black px-1.5 text-[10px] font-semibold">{LABEL_STATUS[m.status]}</span>
                    )}
                  </div>
                </div>

                {/* Tombol untuk mengatur jumlah porsi. */}
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" disabled={!bisa || q === 0} onClick={() => ubah(m.id, -1)} aria-label={`Kurangi ${m.nama}`}
                    className="h-8 w-8 rounded-md border border-neutral-800 font-semibold disabled:border-neutral-300 disabled:text-neutral-400">−</button>
                  <span className="w-8 text-center text-sm font-bold">{q}</span>
                  <button type="button" disabled={!bisa} onClick={() => ubah(m.id, 1)} aria-label={`Tambah ${m.nama}`}
                    className="h-8 w-8 rounded-md border border-neutral-800 font-semibold disabled:border-neutral-300 disabled:text-neutral-400">+</button>
                </div>
              </div>
            );
          })}
          {tampil.length === 0 && <p className="col-span-3 text-sm text-neutral-600">Tidak ada menu yang cocok.</p>}
        </div>

        <p className="mt-4 text-xs text-neutral-600">Menu Habis, Nonaktif, atau tanpa resep tidak dapat dipesan.</p>

        {/* Menampilkan pesan kesalahan jika pesanan gagal dibuat. */}
        {state?.message && (
          <div role="alert" className="mt-4 border-2 border-black p-3 text-sm">
            <p className="font-bold">{state.message}</p>
            {state.kekurangan && state.kekurangan.length > 0 && (
              <ul className="mt-1 list-disc pl-5">
                {state.kekurangan.map((k) => (
                  <li key={k.nama}>
                    Kurang: {k.nama} (dibutuhkan {k.dibutuhkan} {k.satuan}, tersedia {k.tersedia} {k.satuan})
                  </li>
                ))}
              </ul>
            )}
            {state.kekurangan && <p className="mt-1 text-xs">Kebutuhan dihitung dari seluruh item dalam pesanan.</p>}
          </div>
        )}
      </section>

      {/* ===================== BAGIAN KANAN: RINGKASAN PESANAN ===================== */}
      <aside className="w-96 shrink-0 rounded-xl border border-neutral-800 p-5">
        <h2 className="mb-4 text-lg font-bold">Ringkasan Pesanan</h2>

        {/* Memilih nomor meja. */}
        <label htmlFor="nomorMeja" className="mb-1 block text-xs font-semibold">Nomor Meja (1-10)</label>
        <select id="nomorMeja" name="nomorMeja" value={meja} onChange={(e) => setMeja(e.target.value)}
          className={"h-10 w-full rounded-lg bg-white px-3 text-sm " + (errors.nomorMeja ? "border-2 border-black" : "border border-neutral-800")}>
          <option value="">- pilih meja -</option>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>Meja {n}</option>
          ))}
        </select>
        {errors.nomorMeja && <p className="mt-1 text-xs font-semibold">{errors.nomorMeja}</p>}

        {/* Memilih metode pembayaran. */}
        <p className="mb-1 mt-4 text-xs font-semibold">Metode Bayar</p>
        <div className="flex gap-3">
          {[["TUNAI", "Tunai"], ["QRIS", "QRIS"]].map(([nilai, label]) => (
            <label key={nilai} className={"flex h-10 flex-1 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold " + (metode === nilai ? "border-2 border-black" : "border border-neutral-800")}>
              <input type="radio" name="metode" value={nilai} checked={metode === nilai} onChange={() => setMetode(nilai)} />
              {label}
            </label>
          ))}
        </div>
        {errors.metode && <p className="mt-1 text-xs font-semibold">{errors.metode}</p>}

        {/* Menampilkan menu yang dipilih beserta jumlah dan harganya. */}
        <p className="mb-1 mt-4 border-b border-neutral-800 pb-1 text-xs font-semibold">Item</p>
        {dipilih.length === 0 && <p className="py-2 text-sm text-neutral-600">Belum ada menu dipilih.</p>}
        {dipilih.map((m) => (
          <div key={m.id} className="flex justify-between py-1 text-sm">
            <span>{m.nama} × {jumlah[m.id]}</span>
            <span className="font-medium">{formatSen(parseSkala(m.harga, SKALA_UANG) * BigInt(jumlah[m.id]))}</span>
            {/* Mengirim ID menu dan jumlah porsinya ke server. */}
            <input type="hidden" name="menuId" value={m.id} />
            <input type="hidden" name="jumlah" value={jumlah[m.id]} />
          </div>
        ))}
        {errors.items && <p className="mt-1 text-xs font-semibold">{errors.items}</p>}

        {/* Rincian subtotal, service, dan pajak. */}
        <div className="mt-3 space-y-1 border-t border-neutral-800 pt-3 text-sm text-neutral-700">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatSen(biaya.subtotal)}</span></div>
          <div className="flex justify-between"><span>Service 5%</span><span>{formatSen(biaya.service)}</span></div>
          <div className="flex justify-between"><span>Pajak 10% (dari subtotal + service)</span><span>{formatSen(biaya.pajak)}</span></div>
        </div>

        {/* Menampilkan total biaya pesanan. */}
        <div className="mt-2 flex items-baseline justify-between border-t border-neutral-800 pt-3">
          <span className="text-base font-bold">Total</span>
          <span className="text-lg font-bold">{formatSen(biaya.total)}</span>
        </div>

        {/* Tombol untuk mengirim pesanan ke server. */}
        <button type="submit" disabled={pending} className="mt-5 h-12 w-full rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400">
          {pending ? "Membuat pesanan..." : "Buat Pesanan"}
        </button>
        <p className="mt-3 text-xs text-neutral-600">Stok bahan berkurang otomatis sesuai resep saat pesanan dibuat (status awal: Baru).</p>
      </aside>
    </form>
  );
}