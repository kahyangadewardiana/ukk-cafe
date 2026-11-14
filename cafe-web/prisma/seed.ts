// Seeder akun staf (soal: "Akun Kasir dan Manajer disiapkan lewat seeder").
// Aman dijalankan berulang: akun yang sama dibuat ulang ke keadaan awalnya,
// tidak menggandakan data.
// Jalankan:  npm run db:seed
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

const STAF = [
  { username: "kasir01", nama: "Kasir Satu", role: "KASIR" as const, password: "Kasir1234" },
  { username: "manajer01", nama: "Manajer Satu", role: "MANAGER" as const, password: "Manajer1234" },
];

async function main() {
  for (const s of STAF) {
    const password = await bcrypt.hash(s.password, 10);
    await prisma.user.upsert({
      where: { username: s.username },
      update: { nama: s.nama, role: s.role, password, wajibGantiPassword: false },
      create: { username: s.username, nama: s.nama, role: s.role, password },
    });
    console.log(`Akun ${s.role}: ${s.username} / ${s.password}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
