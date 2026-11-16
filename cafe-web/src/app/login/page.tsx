import { redirect } from "next/navigation";
import { getSessionUser, homePath } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  // Sudah login sebagai staf -> langsung ke halaman perannya.
  const user = await getSessionUser();
  const home = user ? homePath(user.role) : null;
  if (home) redirect(home);

  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-sm rounded-xl border border-neutral-800 p-8">
        <h1 className="text-2xl font-bold text-center text-black">Kedai Kopi Senja</h1>
        <p className="mb-6 mt-1 text-sm text-neutral-600 text-center">Login staf (Kasir dan Manajer)</p>
        <LoginForm />
      </div>
    </main>
  );
}
