import StaffShell from "@/components/StaffShell";
import { requireRole } from "@/lib/auth";

export default async function KasirLayout({ children }: { children: React.ReactNode }) {
  // Peran selain Kasir ditolak, juga bila alamat dibuka langsung.
  const user = await requireRole("KASIR");
  return (
    <StaffShell username={user.username} roleLabel="Kasir">
      {children}
    </StaffShell>
  );
}
