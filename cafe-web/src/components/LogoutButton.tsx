import { logoutAction } from "@/app/login/actions";

// Halaman logout dan ngedirect ke halaman login
export default function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="h-9 w-full rounded-lg border border-neutral-800 px-4 text-sm font-semibold hover:bg-neutral-100"
      >
        Keluar
      </button>
    </form>
  );
}
