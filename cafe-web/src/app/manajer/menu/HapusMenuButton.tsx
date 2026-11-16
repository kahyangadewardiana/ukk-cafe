"use client";

import { hapusMenuAction } from "./actions";

export default function HapusMenuButton({ id, nama }: { id: number; nama: string }) {
  return (
    <form
      action={hapusMenuAction}
      onSubmit={(e) => {
        // confirm = kotak tanya Ya/Batal bawaan browser.
        if (!confirm(`Hapus menu "${nama}" beserta resepnya? Tindakan ini tidak bisa dibatalkan.`)) {
          e.preventDefault(); // dijawab Batal -> formulir tidak jadi dikirim
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="rounded-lg border border-black px-3 py-1 text-xs font-semibold hover:bg-neutral-100">
        Hapus
      </button>
    </form>
  );
}
