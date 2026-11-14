import StaffShell from "@/components/StaffShell";
import { requireRole } from "@/lib/auth";

export default async function ManajerLayout({ children }: { children: React.ReactNode }) {
  // Kelola menu, resep, bahan, stok masuk, dan laporan hanya Manajer (butir 9).
  const user = await requireRole("MANAGER");
  return (
    <StaffShell username={user.username} roleLabel="Manajer">
      {children}
    </StaffShell>
  );
}
