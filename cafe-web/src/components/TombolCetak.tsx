"use client";

// FILE INI: tombol "Cetak Struk". Saat ditekan, browser membuka jendela cetak (atau "Simpan sebagai PDF").
// Yang tercetak hanya kertas struk, karena bagian lain halaman diberi "print:hidden".

export default function TombolCetak() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-11 rounded-lg bg-black text-sm font-semibold text-white"
    >
      Cetak Struk
    </button>
  );
}
