// Mengatur proses utama pesanan dan stok bahan.
// 1. buatPesanan: memeriksa menu dan stok, menghitung biaya, lalu menyimpan pesanan.
// 2. ubahStatusPesanan: mengubah status pesanan secara berurutan.
// 3. batalkanPesanan: membatalkan pesanan dan mengembalikan stok.
//
// Fungsi ini digunakan oleh Kasir dan nantinya juga oleh API Pelanggan.
// Dengan begitu, aturan pesanan dan stok tetap sama.

import { formatSkala, parseSkala, SKALA_STOK, SKALA_UANG } from "@/lib/uang";
import {
  cariKekurangan,
  hitungBiaya,
  hitungKebutuhan,
  nomorPesananDariId,
  takaranKeMili,
  type Metode,
} from "@/lib/pesanan";
import { prisma } from "@/lib/prisma";

// Data bahan yang stoknya kurang untuk ditampilkan kepada Kasir.
export type BahanKurang = { nama: string; satuan: string; dibutuhkan: string; tersedia: string };

export type HasilBuat =
  | { ok: true; orderId: number; nomorPesanan: string }
  | { ok: false; kode: "MENU_TIDAK_BISA" | "SUDAH_ADA_BARU" | "STOK_BERUBAH"; pesan: string }
  | { ok: false; kode: "STOK_KURANG"; pesan: string; kekurangan: BahanKurang[] };

// Error khusus jika stok berubah saat pesanan sedang dibuat.
class StokBerubah extends Error {}

type MasukanBuat = {
  createdById: number; // ID pengguna yang membuat pesanan.
  customerId: number | null; // ID pelanggan, atau null jika pesanan dibuat Kasir.
  nomorMeja: number;
  metode: Metode;
  items: { menuId: number; jumlah: number }[];
};

// Mengambil data menu, resep, dan stok terbaru.
// Sekaligus memeriksa apakah menu bisa dipesan dan stoknya cukup.
async function periksa(items: { menuId: number; jumlah: number }[]) {
  const menus = await prisma.menu.findMany({
    where: { id: { in: items.map((i) => i.menuId) } },
    include: { resep: { include: { ingredient: true } } },
  });

  // Memastikan semua menu tersedia, aktif, dan sudah memiliki resep.
  const petaMenu = new Map(menus.map((m) => [m.id, m]));
  const bermasalah: string[] = [];
  for (const it of items) {
    const m = petaMenu.get(it.menuId);
    if (!m) bermasalah.push(`Menu nomor ${it.menuId} tidak ditemukan`);
    else if (!m.isActive) bermasalah.push(`${m.namaMenu} (nonaktif)`);
    else if (m.resep.length === 0) bermasalah.push(`${m.namaMenu} (belum ada resep)`);
  }
  if (bermasalah.length > 0) return { masalahMenu: bermasalah } as const;

  // Menghitung total kebutuhan bahan dari semua menu yang dipesan.
  const kebutuhan = hitungKebutuhan(
    items.map((it) => ({
      jumlah: it.jumlah,
      resep: (petaMenu.get(it.menuId)?.resep ?? []).map((r) => ({
        ingredientId: r.ingredientId,
        takaranMili: takaranKeMili(r.jumlahBahan),
      })),
    })),
  );

  // Menyimpan informasi nama, satuan, dan stok setiap bahan.
  const infoBahan = new Map<number, { nama: string; satuan: string; stokMili: bigint }>();
  for (const m of menus) {
    for (const r of m.resep) {
      infoBahan.set(r.ingredientId, {
        nama: r.ingredient.namaBahan,
        satuan: r.ingredient.satuanDasar,
        stokMili: parseSkala(r.ingredient.stok, SKALA_STOK),
      });
    }
  }
  const stok = new Map([...infoBahan].map(([id, b]) => [id, b.stokMili]));
  const kurang = cariKekurangan(kebutuhan, stok);

  return { petaMenu, kebutuhan, infoBahan, kurang } as const;
}

// Mengubah data kekurangan stok menjadi format yang mudah dibaca Kasir.
function keBahanKurang(
  kurang: ReturnType<typeof cariKekurangan>,
  info: Map<number, { nama: string; satuan: string }>,
): BahanKurang[] {
  return kurang.map((k) => ({
    nama: info.get(k.ingredientId)?.nama ?? `Bahan ${k.ingredientId}`,
    satuan: info.get(k.ingredientId)?.satuan ?? "",
    dibutuhkan: formatSkala(k.dibutuhkanMili, SKALA_STOK).replace(/\.?0+$/, ""),
    tersedia: formatSkala(k.tersediaMili, SKALA_STOK).replace(/\.?0+$/, ""),
  }));
}

const pesanStokKurang = "Pesanan ditolak: stok bahan tidak cukup";

export async function buatPesanan(masukan: MasukanBuat): Promise<HasilBuat> {
  // A. Memastikan pelanggan hanya memiliki satu pesanan berstatus Baru.
  if (masukan.customerId !== null) {
    const adaBaru = await prisma.order.count({ where: { customerId: masukan.customerId, status: "BARU" } });
    if (adaBaru > 0) {
      return { ok: false, kode: "SUDAH_ADA_BARU", pesan: "Masih ada pesanan berstatus Baru. Tunggu sampai diproses." };
    }
  }

  // B. Memeriksa apakah menu bisa dipesan dan stok bahan mencukupi.
  const cek = await periksa(masukan.items);
  if ("masalahMenu" in cek) {
    return { ok: false, kode: "MENU_TIDAK_BISA", pesan: "Menu tidak dapat dipesan: " + cek.masalahMenu.join(", ") };
  }
  if (cek.kurang.length > 0) {
    return { ok: false, kode: "STOK_KURANG", pesan: pesanStokKurang, kekurangan: keBahanKurang(cek.kurang, cek.infoBahan) };
  }

  // C. Menghitung harga setiap menu dan total biaya pesanan.
  // Harga yang digunakan adalah harga menu saat pesanan dibuat.
  let subtotal = 0n;
  const itemSiapSimpan = masukan.items.map((it) => {
    const menu = cek.petaMenu.get(it.menuId)!;
    const hargaSen = parseSkala(menu.hargaJual, SKALA_UANG);
    const subtotalItem = hargaSen * BigInt(it.jumlah);
    subtotal += subtotalItem;
    return {
      menuId: it.menuId,
      jumlah: it.jumlah,
      hargaSatuan: formatSkala(hargaSen, SKALA_UANG),
      subtotalItem: formatSkala(subtotalItem, SKALA_UANG),
      // Menyimpan jumlah bahan yang dipakai untuk setiap item pesanan.
      // Data ini digunakan untuk mengembalikan stok jika pesanan dibatalkan.
      bahan: {
        create: menu.resep.map((r) => ({
          ingredientId: r.ingredientId,
          jumlahDipakai: formatSkala(takaranKeMili(r.jumlahBahan) * BigInt(it.jumlah), SKALA_STOK),
        })),
      },
    };
  });
  const biaya = hitungBiaya(subtotal);

  // D. Menyimpan pesanan dan mengurangi stok dalam satu transaksi.
  // Jika salah satu proses gagal, semua perubahan dibatalkan.
  try {
    const order = await prisma.$transaction(async (tx) => {
      // Memeriksa ulang pesanan Baru milik pelanggan di dalam transaksi.
      if (masukan.customerId !== null) {
        const adaBaru = await tx.order.count({ where: { customerId: masukan.customerId, status: "BARU" } });
        if (adaBaru > 0) throw new Error("SUDAH_ADA_BARU");
      }

      // Menyimpan pesanan terlebih dahulu dengan nomor sementara.
      // Nomor pesanan sebenarnya dibuat setelah mendapatkan ID dari database.
      const dibuat = await tx.order.create({
        data: {
          nomorPesanan: "TMP-" + crypto.randomUUID().replace(/-/g, "").slice(0, 20),
          createdById: masukan.createdById,
          customerId: masukan.customerId,
          nomorMeja: masukan.nomorMeja,
          metodePembayaran: masukan.metode,
          subtotal: formatSkala(biaya.subtotal, SKALA_UANG),
          biayaLayanan: formatSkala(biaya.service, SKALA_UANG),
          pajak: formatSkala(biaya.pajak, SKALA_UANG),
          total: formatSkala(biaya.total, SKALA_UANG),
          items: { create: itemSiapSimpan },
        },
        select: { id: true },
      });

      // Mengurangi stok hanya jika jumlah stok masih mencukupi.
      // Jika stok berubah karena pesanan lain, proses transaksi akan dibatalkan.
      for (const [ingredientId, butuhMili] of cek.kebutuhan) {
        const butuh = formatSkala(butuhMili, SKALA_STOK);
        const hasil = await tx.ingredient.updateMany({
          where: { id: ingredientId, stok: { gte: butuh } },
          data: { stok: { decrement: butuh } },
        });
        if (hasil.count !== 1) throw new StokBerubah();
      }

      // Mengganti nomor sementara dengan nomor pesanan sebenarnya.
      const nomorPesanan = nomorPesananDariId(dibuat.id);
      await tx.order.update({ where: { id: dibuat.id }, data: { nomorPesanan } });
      return { id: dibuat.id, nomorPesanan };
    });

    return { ok: true, orderId: order.id, nomorPesanan: order.nomorPesanan };
  } catch (e) {
    if (e instanceof Error && e.message === "SUDAH_ADA_BARU") {
      return { ok: false, kode: "SUDAH_ADA_BARU", pesan: "Masih ada pesanan berstatus Baru. Tunggu sampai diproses." };
    }
    if (e instanceof StokBerubah) {
      // Memeriksa ulang stok terbaru setelah terjadi perubahan.
      const ulang = await periksa(masukan.items);
      if (!("masalahMenu" in ulang) && ulang.kurang.length > 0) {
        return { ok: false, kode: "STOK_KURANG", pesan: pesanStokKurang, kekurangan: keBahanKurang(ulang.kurang, ulang.infoBahan) };
      }
      return { ok: false, kode: "STOK_BERUBAH", pesan: "Stok baru saja berubah. Silakan coba buat pesanan lagi." };
    }
    throw e;
  }
}

export type HasilUbah = { ok: true } | { ok: false; pesan: string };

// Mengubah status pesanan sesuai urutan: Baru -> Diproses -> Selesai.
// Perubahan hanya dilakukan jika status pesanan masih sesuai dengan status sebelumnya.
export async function ubahStatusPesanan(id: number, ke: "DIPROSES" | "SELESAI"): Promise<HasilUbah> {
  const dari = ke === "DIPROSES" ? "BARU" : "DIPROSES";
  const hasil = await prisma.order.updateMany({ where: { id, status: dari }, data: { status: ke } });
  if (hasil.count === 0) {
    return { ok: false, pesan: "Status pesanan tidak dapat diubah (urutannya harus Baru, Diproses, lalu Selesai)" };
  }
  return { ok: true };
}

// Membatalkan pesanan yang masih berstatus Baru dan mengembalikan stok bahan.
export async function batalkanPesanan(id: number): Promise<HasilUbah> {
  return prisma.$transaction(async (tx) => {
    // Langkah 1: mengubah status menjadi Dibatalkan jika masih Baru.
    // Cara ini mencegah stok dikembalikan lebih dari satu kali.
    const hasil = await tx.order.updateMany({ where: { id, status: "BARU" }, data: { status: "DIBATALKAN" } });
    if (hasil.count === 0) {
      return { ok: false, pesan: "Pesanan hanya dapat dibatalkan saat berstatus Baru" } as const;
    }

    // Langkah 2: mengambil catatan bahan yang digunakan saat pesanan dibuat.
    // Jumlah bahan dikelompokkan berdasarkan ID bahan.
    const dipakai = await tx.orderItemIngredient.findMany({ where: { orderItem: { orderId: id } } });
    const perBahan = new Map<number, bigint>();
    for (const d of dipakai) {
      perBahan.set(d.ingredientId, (perBahan.get(d.ingredientId) ?? 0n) + takaranKeMili(d.jumlahDipakai));
    }
    // Mengembalikan stok setiap bahan sesuai jumlah yang sebelumnya digunakan.
    for (const [ingredientId, mili] of perBahan) {
      await tx.ingredient.update({
        where: { id: ingredientId },
        data: { stok: { increment: formatSkala(mili, SKALA_STOK) } },
      });
    }
    return { ok: true } as const;
  });
}