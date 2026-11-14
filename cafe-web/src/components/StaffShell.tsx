// Kerangka sementara halaman staf (sidebar + konten), mengikuti wireframe.
// Menu navigasi diisi nanti saat halaman Kasir dan Manajer dibuat.

import LogoutButton from "@/components/LogoutButton";

export default function StaffShell({
  username,
  roleLabel,
  children,
}: {
  username: string | null;
  roleLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-white text-black">
      <aside className="flex w-60 flex-col justify-between border-r border-neutral-800 p-4">
        <div>
          <p className="text-lg font-bold">Kedai Kopi Senja</p>
          <p className="mt-1 text-sm text-neutral-600">
            {username} ({roleLabel})
          </p>
        </div>
        <LogoutButton />
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
