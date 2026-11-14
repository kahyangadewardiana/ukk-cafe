"use client";

// FILE INI: daftar menu di sidebar (kiri). Menu yang sedang dibuka ditandai hitam.
// "use client" di atas karena kita perlu tahu alamat halaman yang sedang dibuka.

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  // pathname = alamat halaman sekarang, contoh: "/kasir/menu"
  const pathname = usePathname();

  return (
    <nav className="mt-6 flex flex-col gap-1">
      {items.map((item) => {
        const aktif = pathname.startsWith(item.href); // menu ini yang sedang dibuka?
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
