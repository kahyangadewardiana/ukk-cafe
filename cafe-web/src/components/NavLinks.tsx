"use client";

// Komponen untuk menampilkan daftar menu navigasi sidebar.

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  // Mengambil alamat halaman yang sedang dibuka.
  const pathname = usePathname();

  // Menampilkan daftar menu dan menandai menu yang sedang aktif.
  return (
    <nav className="mt-6 flex flex-col gap-1">
      {items.map((item) => {
        const aktif = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              "rounded-lg px-3 py-2 text-sm font-semibold " +
              (aktif ? "bg-black text-white" : "hover:bg-neutral-100")
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}