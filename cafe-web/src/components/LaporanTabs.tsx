"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TAB = [
  { href: "/manajer/laporan/penjualan", label: "Penjualan per Menu" },
  { href: "/manajer/laporan/bahan-menipis", label: "Bahan Menipis" },
  { href: "/manajer/laporan/margin", label: "Margin per Menu" },
];

export default function LaporanTabs() {
  const alamat = usePathname();
  return (
    <nav className="mb-6 flex gap-2">
      {TAB.map((t) => {
        const aktif = alamat.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={"h-10 rounded-lg border px-4 text-sm font-semibold leading-10 " + (aktif ? "border-black bg-black text-white" : "border-neutral-800 bg-white")}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}