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

// Satu bahan yang kurang, siap ditampilkan ke Kasir.
export type BahanKurang = { nama: string; satuan: string; dibutuhkan: string; tersedia: string };

export type HasilBuat =
  | { ok: true; orderId: number; nomorPesanan: string }
  | { ok: false; kode: "MENU_TIDAK_BISA" | "SUDAH_ADA_BARU" | "STOK_BERUBAH"; pesan: string }
  | { ok: false; kode: "STOK_KURANG"; pesan: string; kekurangan: BahanKurang[] };

// Tanda khusus: "stok tiba-tiba berubah di tengah jalan" (ada pesanan lain yang menyerobot).
class StokBerubah extends Error {}

type MasukanBuat = {
  createdById: number; // yang membuat pesanan (Kasir, atau Pelanggan kalau dari APK)
  customerId: number | null; // Pelanggan pemilik pesanan (null kalau dibuat Kasir)
  nomorMeja: number;
  metode: Metode;
  items: { menuId: number; jumlah: number }[];
};

// Ambil menu + resep + stok terbaru, lalu periksa: menu boleh dipesan? stok cukup?
async function periksa(items: { menuId: number; jumlah: number }[]) {
  const menus = await prisma.menu.findMany({
    where: { id: { in: items.map((i) => i.menuId) } },
    include: { resep: { include: { ingredient: true } } },
  });

  // 1. Semua menu harus ada, aktif, dan punya resep.
  const petaMenu = new Map(menus.map((m) => [m.id, m]));
  const bermasalah: string[] = [];
  for (const it of items) {
    const m = petaMenu.get(it.menuId);
    if (!m) bermasalah.push(`Menu nomor ${it.menuId} tidak ditemukan`);
    else if (!m.isActive) bermasalah.push(`${m.namaMenu} (nonaktif)`);
    else if (m.resep.length === 0) bermasalah.push(`${m.namaMenu} (belum ada resep)`);
  }
  if (bermasalah.length > 0) return { masalahMenu: bermasalah } as const;

  // 2. Hitung kebutuhan bahan GABUNGAN seluruh item, bandingkan dengan stok.
  const kebutuhan = hitungKebutuhan(
    items.map((it) => ({
      jumlah: it.jumlah,
      resep: (petaMenu.get(it.menuId)?.resep ?? []).map((r) => ({
        ingredientId: r.ingredientId,
        takaranMili: takaranKeMili(r.jumlahBahan),
      })),
    })),
  );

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

// Ubah daftar kekurangan jadi tulisan untuk Kasir.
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
  // A. Aturan Pelanggan: hanya boleh punya SATU pesanan berstatus Baru.
  if (masukan.customerId !== null) {
    const adaBaru = await prisma.order.count({ where: { customerId: masukan.customerId, status: "BARU" } });
    if (adaBaru > 0) {
      return { ok: false, kode: "SUDAH_ADA_BARU", pesan: "Masih ada pesanan berstatus Baru. Tunggu sampai diproses." };
    }
  }

  // B. Periksa menu dan stok.
  const cek = await periksa(masukan.items);
  if ("masalahMenu" in cek) {
    return { ok: false, kode: "MENU_TIDAK_BISA", pesan: "Menu tidak dapat dipesan: " + cek.masalahMenu.join(", ") };
  }
  if (cek.kurang.length > 0) {
    return { ok: false, kode: "STOK_KURANG", pesan: pesanStokKurang, kekurangan: keBahanKurang(cek.kurang, cek.infoBahan) };
  }

  // C. Hitung uang (dalam sen, bilangan bulat). Harga diambil SAAT INI dan disimpan di pesanan (foto harga).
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
      // Catatan bahan yang dipotong per item (dipakai saat batal supaya yang kembali SAMA dengan yang dipotong).
      bahan: {
        create: menu.resep.map((r) => ({
          ingredientId: r.ingredientId,
          jumlahDipakai: formatSkala(takaranKeMili(r.jumlahBahan) * BigInt(it.jumlah), SKALA_STOK),
        })),
      },
    };
  });
  const biaya = hitungBiaya(subtotal);

  // D. Simpan semuanya dalam SATU PAKET (transaksi): pesanan + item + potong stok.
  //    Kalau satu langkah gagal, semuanya dibatalkan. Tidak ada pesanan setengah jadi.
  try {
    const order = await prisma.$transaction(async (tx) => {
      // Pelanggan: periksa lagi di dalam paket (menutup celah dua permintaan bersamaan).
      if (masukan.customerId !== null) {
        const adaBaru = await tx.order.count({ where: { customerId: masukan.customerId, status: "BARU" } });
        if (adaBaru > 0) throw new Error("SUDAH_ADA_BARU");
      }

      // Nomor pesanan butuh id, id baru ada setelah disimpan. Jadi pakai nomor sementara dulu.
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

      // Kurangi stok. "stok >= butuh" ikut diperiksa DI DALAM perintah update itu sendiri.
      // Jadi kalau di detik yang sama ada pesanan lain yang menghabiskan stok, update ini
      // tidak mengenai baris apa pun (count = 0) dan kita batalkan semuanya.
      for (const [ingredientId, butuhMili] of cek.kebutuhan) {
        const butuh = formatSkala(butuhMili, SKALA_STOK);
        const hasil = await tx.ingredient.updateMany({
          where: { id: ingredientId, stok: { gte: butuh } },
          data: { stok: { decrement: butuh } },
        });
        if (hasil.count !== 1) throw new StokBerubah();
      }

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
      // Stok baru saja berubah. Periksa ulang supaya Kasir tahu bahan mana yang kurang sekarang.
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

// Baru -> Diproses, atau Diproses -> Selesai. Tidak ada jalan lain (tidak boleh loncat).
// "where: { id, status: dari }" memastikan perubahan hanya terjadi kalau status MASIH seperti yang kita kira.
export async function ubahStatusPesanan(id: number, ke: "DIPROSES" | "SELESAI"): Promise<HasilUbah> {
  const dari = ke === "DIPROSES" ? "BARU" : "DIPROSES";
  const hasil = await prisma.order.updateMany({ where: { id, status: dari }, data: { status: ke } });
  if (hasil.count === 0) {
    return { ok: false, pesan: "Status pesanan tidak dapat diubah (urutannya harus Baru, Diproses, lalu Selesai)" };
  }
  return { ok: true };
}

// Batal: hanya saat Baru. Stok kembali sebesar yang dulu dipotong (dibaca dari catatan per item).
export async function batalkanPesanan(id: number): Promise<HasilUbah> {
  return prisma.$transaction(async (tx) => {
    // Langkah 1: ganti status jadi Dibatalkan, TAPI hanya kalau masih Baru.
    // Langkah ini juga mencegah stok dikembalikan dua kali kalau tombol ditekan dua kali.
    const hasil = await tx.order.updateMany({ where: { id, status: "BARU" }, data: { status: "DIBATALKAN" } });
    if (hasil.count === 0) {
      return { ok: false, pesan: "Pesanan hanya dapat dibatalkan saat berstatus Baru" } as const;
    }

    // Langkah 2: kembalikan stok. Jumlahkan dulu per bahan, lalu tambahkan.
    const dipakai = await tx.orderItemIngredient.findMany({ where: { orderItem: { orderId: id } } });
    const perBahan = new Map<number, bigint>();
    for (const d of dipakai) {
      perBahan.set(d.ingredientId, (perBahan.get(d.ingredientId) ?? 0n) + takaranKeMili(d.jumlahDipakai));
    }
    for (const [ingredientId, mili] of perBahan) {
      await tx.ingredient.update({
        where: { id: ingredientId },
        data: { stok: { increment: formatSkala(mili, SKALA_STOK) } },
      });
    }
    return { ok: true } as const;
  });
}
