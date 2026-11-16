import { redirect } from "next/navigation";
import { getSessionUser, homePath } from "@/lib/auth";

// Halaman awal hanya mengarahkan saja: sudah login -> halaman perannya, belum -> /login.
export default async function Home() {
  const user = await getSessionUser();
  redirect((user && homePath(user.role)) ?? "/login");
}