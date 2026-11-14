"use client";

// FILE INI: tabel daftar pelanggan + tombol "Reset Password" di tiap baris,
// dan kotak yang menampilkan password sementara setelah tombol ditekan.
// Sesuai wireframe W07.

import { useActionState } from "react";
import { resetPasswordAction } from "./actions";

type Baris = { id: number; nomorTelepon: string; terdaftar: string };

export default function ResetTable({ baris }: { baris: Baris[] }) {
  // hasil   = jawaban terakhir dari tombol (password sementara, atau pesan error)
  // pending = true saat tombol sedang diproses
  const [hasil, formAction, pending] = useActionState(resetPasswordAction, undefined);

  return (
    <form action={formAction} className="space-y-6">
      <table className="w-full max-w-3xl border border-neutral-800 text-sm">
        <thead className="bg-neutral-200 text-left text-xs">
          <tr>
            <th className="px-3 py-3">Nomor HP</th>
            <th className="px-3 py-3">Terdaftar</th>
            <th className="px-3 py-3">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {baris.length === 0 && (
            <tr>
              <td colSpan={3} className="px-3 py-6 text-center text-neutral-600">
                Pelanggan tidak ditemukan.
              </td>
            </tr>
          )}
          {baris.map((b) => (
            <tr key={b.id} className="border-t border-neutral-300">
              <td className="px-3 py-3">{b.nomorTelepon}</td>
              <td className="px-3 py-3">{b.terdaftar}</td>
              <td className="px-3 py-3">
                {/* name="userId" + value={id}: begini tombol memberi tahu SIAPA yang mau di-reset */}
                <button
                  type="submit"
                  name="userId"
                  value={b.id}
                  disabled={pending}
                  className="h-9 rounded-lg bg-black px-4 text-xs font-semibold text-white disabled:bg-neutral-400"
                >
                  Reset Password
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Kalau gagal, tampilkan pesannya */}
      {hasil?.error && (
        <div role="alert" className="max-w-xl border-2 border-black px-3 py-2 text-sm font-semibold">
          {hasil.error}
        </div>
      )}

      {/* Kalau berhasil, tampilkan password sementara */}
      {hasil?.passwordSementara && (
        <div className="max-w-xl rounded-xl border border-neutral-800 p-5">
          <h2 className="text-base font-bold">Password sementara dibuat</h2>
          <p className="mt-2 text-sm text-neutral-600">Nomor HP: {hasil.nomorTelepon}</p>
          <p className="mt-2 inline-block rounded-lg border border-neutral-800 bg-neutral-200 px-4 py-3 font-mono text-xl font-bold">
            {hasil.passwordSementara}
          </p>
          <p className="mt-3 text-sm">Pelanggan wajib mengganti password ini saat login berikutnya.</p>
          <p className="mt-1 text-xs text-neutral-600">
            Catat sekarang. Password ini tidak akan ditampilkan lagi setelah halaman ditutup.
          </p>
        </div>
      )}
    </form>
  );
}
