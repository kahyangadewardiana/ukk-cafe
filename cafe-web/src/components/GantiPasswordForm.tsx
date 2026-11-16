"use client";

// Komponen formulir ganti password yang digunakan oleh Kasir dan Manajer.

import { useActionState } from "react";
import { gantiPasswordAction } from "@/app/ganti-password/actions";

export default function GantiPasswordForm() {
  // Mengelola hasil pengiriman form dan status proses penyimpanan.
  const [state, formAction, pending] = useActionState(gantiPasswordAction, undefined);

  // Menampilkan formulir ganti password.
  return (
    <form action={formAction} className="w-full max-w-md space-y-4 rounded-xl border border-neutral-800 p-6">
      <h2 className="text-lg font-bold">Ganti Password</h2>

      {/* Menampilkan pesan jika terjadi kesalahan. */}
      {state?.error && (
        <div role="alert" className="border-2 border-black px-3 py-2 text-sm font-semibold">
          {state.error}
        </div>
      )}

      {/* Menampilkan pesan jika password berhasil diganti. */}
      {state?.sukses && (
        <div role="status" className="border border-black bg-neutral-100 px-3 py-2 text-sm font-semibold">
          Password berhasil diganti.
        </div>
      )}

      {/* Input untuk memasukkan password baru. */}
      <div>
        <label htmlFor="passwordBaru" className="mb-1 block text-xs font-semibold">
          Password baru
        </label>
        <input
          id="passwordBaru"
          name="passwordBaru" // Nama field yang dibaca oleh actions.ts.
          type="password"
          autoComplete="new-password"
          className="h-10 w-full rounded-lg border border-neutral-800 px-3 text-sm outline-none focus:ring-2 focus:ring-black"
        />
        <p className="mt-1 text-xs text-neutral-600">Minimal 8 karakter</p>
      </div>

      {/* Input untuk memastikan password baru sesuai dengan konfirmasi. */}
      <div>
        <label htmlFor="konfirmasi" className="mb-1 block text-xs font-semibold">
          Konfirmasi password baru
        </label>
        <input
          id="konfirmasi"
          name="konfirmasi"
          type="password"
          autoComplete="new-password"
          className="h-10 w-full rounded-lg border border-neutral-800 px-3 text-sm outline-none focus:ring-2 focus:ring-black"
        />
      </div>

      {/* Tombol untuk menyimpan password baru. */}
      <button
        type="submit"
        disabled={pending}
        className="h-11 w-full rounded-lg bg-black text-sm font-semibold text-white disabled:bg-neutral-400"
      >
        {pending ? "Menyimpan..." : "Simpan Password"}
      </button>
    </form>
  );
}