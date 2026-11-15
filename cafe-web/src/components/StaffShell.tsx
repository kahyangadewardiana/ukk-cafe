// FILE INI: "bingkai" halaman staf: sidebar di kiri, isi halaman di kanan (sesuai wireframe).
// Berkas ini MENGGANTIKAN StaffShell.tsx yang lama (menu Manajer sekarang lengkap).

import LogoutButton from "@/components/LogoutButton";
import NavLinks from "@/components/NavLinks";

// Daftar menu Kasir. Menu lain (Buat Pesanan, Daftar Pesanan) ditambah nanti
// saat halamannya sudah dibuat.
const MENU_KASIR = [
  { href: "/kasir/menu", label: "Daftar Menu" },
  { href: "/kasir/reset-password", label: "Reset Password" },
  { href: "/kasir/ganti-password", label: "Ganti Password" },
];

// Daftar menu Manajer. Menu Laporan ditambah nanti saat halamannya sudah dibuat.
const MENU_MANAJER = [
  { href: "/manajer/bahan", label: "Bahan" },
  { href: "/manajer/menu", label: "Menu" },
  { href: "/manajer/resep", label: "Resep" },
  { href: "/manajer/stok-masuk", label: "Stok Masuk" },
  { href: "/manajer/ganti-password", label: "Ganti Password" },
];

export default function StaffShell({
  username,
  roleLabel,
  children,
}: {
  username: string | null;
  roleLabel: string; // tulisan "Kasir" atau "Manajer" (bukan peran di database)
  children: React.ReactNode;
}) {
  // Pilih daftar menu sesuai tulisan peran.
  const menu = roleLabel === "Kasir" ? MENU_KASIR : MENU_MANAJER;

  return (
    <div className="flex min-h-screen bg-white text-black">
      <aside className="flex w-60 flex-col justify-between border-r border-neutral-800 p-4">
        <div>
          <p className="text-lg font-bold">Kedai Kopi Senja</p>
          <p className="mt-1 text-sm text-neutral-600">
            {username} ({roleLabel})
          </p>
          <NavLinks items={menu} />
        </div>
        <LogoutButton />
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}