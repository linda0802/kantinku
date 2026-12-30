import type { ProdukKantin, ProdukTitipan } from '../types';

export const CATALOG_SEED_VERSION = 3;

export function buildMenuKantin(nowIso: string): ProdukKantin[] {
  return [
    { id: 'pk-1', nama: 'Es Teh Ikat', kategori: 'Minuman', hargaJual: 1000, stok: 40, minStok: 10, updatedAt: nowIso },
    { id: 'pk-2', nama: 'Agar', kategori: 'Minuman & Es', hargaJual: 1000, stok: 30, minStok: 8, updatedAt: nowIso },
    { id: 'pk-3', nama: 'Es Kul-Kul', kategori: 'Minuman & Es', hargaJual: 2000, stok: 25, minStok: 6, updatedAt: nowIso },
    { id: 'pk-4', nama: 'Es Kue', kategori: 'Minuman & Es', hargaJual: 2000, stok: 25, minStok: 6, updatedAt: nowIso },
    { id: 'pk-5', nama: 'Real Good / Kiko', kategori: 'Minuman & Es', hargaJual: 2000, stok: 30, minStok: 8, updatedAt: nowIso },
    { id: 'pk-6', nama: 'Jelly', kategori: 'Minuman & Es', hargaJual: 2000, stok: 30, minStok: 8, updatedAt: nowIso },
    { id: 'pk-7', nama: 'Basreng', kategori: 'Camilan', hargaJual: 2000, stok: 25, minStok: 6, updatedAt: nowIso },
    { id: 'pk-8', nama: 'Pangsit', kategori: 'Camilan', hargaJual: 2000, stok: 24, minStok: 6, updatedAt: nowIso },
    { id: 'pk-9', nama: 'Kriuk', kategori: 'Camilan', hargaJual: 2000, stok: 24, minStok: 6, updatedAt: nowIso },
    { id: 'pk-10', nama: 'Sate', kategori: 'Makanan', hargaJual: 2000, stok: 25, minStok: 6, updatedAt: nowIso },
    { id: 'pk-11', nama: 'Keripik', kategori: 'Camilan', hargaJual: 2500, stok: 20, minStok: 5, updatedAt: nowIso },
    { id: 'pk-12', nama: 'Cireng', kategori: 'Makanan', hargaJual: 2500, stok: 24, minStok: 6, updatedAt: nowIso },
    { id: 'pk-13', nama: 'Roti Goreng', kategori: 'Makanan', hargaJual: 3000, stok: 24, minStok: 5, updatedAt: nowIso },
    { id: 'pk-14', nama: 'Cilok', kategori: 'Makanan', hargaJual: 3000, stok: 30, minStok: 8, updatedAt: nowIso },
    { id: 'pk-15', nama: 'Siomai', kategori: 'Makanan', hargaJual: 3000, stok: 20, minStok: 5, updatedAt: nowIso },
    { id: 'pk-16', nama: 'Keripik Lumpia', kategori: 'Camilan', hargaJual: 3000, stok: 20, minStok: 5, updatedAt: nowIso },
    { id: 'pk-17', nama: 'Odeng', kategori: 'Makanan', hargaJual: 3000, stok: 18, minStok: 5, updatedAt: nowIso },
    { id: 'pk-18', nama: 'Pudot / Mie', kategori: 'Makanan', hargaJual: 4000, stok: 18, minStok: 5, updatedAt: nowIso },
    { id: 'pk-19', nama: 'Otak-Otak', kategori: 'Makanan', hargaJual: 4000, stok: 20, minStok: 5, updatedAt: nowIso },
    { id: 'pk-20', nama: 'Pisang Bakar', kategori: 'Makanan', hargaJual: 4000, stok: 15, minStok: 4, updatedAt: nowIso },
    { id: 'pk-21', nama: 'Burger / Hotdog', kategori: 'Makanan', hargaJual: 4500, stok: 15, minStok: 4, updatedAt: nowIso },
    { id: 'pk-22', nama: 'Sosis Bakar / Mie', kategori: 'Makanan', hargaJual: 5000, stok: 18, minStok: 5, updatedAt: nowIso },
  ];
}

export function buildMenuTitipan(nowIso: string): ProdukTitipan[] {
  return [
    { id: 'pt-1', nama: 'Cheese Roll', namaPemilik: 'Penitip Kue', hargaJual: 1500, bagianPemilik: 1200, bagianKantin: 300, stok: 20, minStok: 5, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-2', nama: 'Darlung', namaPemilik: 'Penitip Kue', hargaJual: 2000, bagianPemilik: 1500, bagianKantin: 500, stok: 18, minStok: 5, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-3', nama: 'Pepe', namaPemilik: 'Penitip Kue', hargaJual: 2500, bagianPemilik: 2000, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-4', nama: 'Sosis Solo', namaPemilik: 'Penitip Snack', hargaJual: 2500, bagianPemilik: 2000, bagianKantin: 500, stok: 18, minStok: 5, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-5', nama: 'Sus / Éclair', namaPemilik: 'Penitip Bakery', hargaJual: 2500, bagianPemilik: 2000, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-6', nama: 'Coklat Crunchy', namaPemilik: 'Penitip Snack', hargaJual: 2500, bagianPemilik: 2000, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-7', nama: 'Samyang Roll', namaPemilik: 'Penitip Snack', hargaJual: 2500, bagianPemilik: 2000, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-8', nama: 'Pizza Mini', namaPemilik: 'Penitip Bakery', hargaJual: 2500, bagianPemilik: 2000, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-9', nama: 'Pangsit Kentang / Roti', namaPemilik: 'Penitip Snack', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-10', nama: 'Cokelat Kacang', namaPemilik: 'Penitip Kue', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-11', nama: 'Martabak Mini', namaPemilik: 'Penitip Kue', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 16, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-12', nama: 'Onigiri', namaPemilik: 'Penitip Snack', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 14, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-13', nama: 'Cheese Ball', namaPemilik: 'Penitip Snack', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 16, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-14', nama: 'Mochi', namaPemilik: 'Penitip Kue', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 16, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-15', nama: 'Donat', namaPemilik: 'Penitip Bakery', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 18, minStok: 5, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-16', nama: 'Bomboloni', namaPemilik: 'Penitip Bakery', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-17', nama: 'Roti Gulung', namaPemilik: 'Penitip Bakery', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 14, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-18', nama: 'Brownies', namaPemilik: 'Penitip Kue', hargaJual: 3000, bagianPemilik: 2500, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-19', nama: 'Macaroni Schotel', namaPemilik: 'Penitip Snack', hargaJual: 5000, bagianPemilik: 4500, bagianKantin: 500, stok: 12, minStok: 3, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-20', nama: 'Puding Susu', namaPemilik: 'Penitip Dessert', hargaJual: 5000, bagianPemilik: 4500, bagianKantin: 500, stok: 12, minStok: 3, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-21', nama: 'Risol Mayo / Ayam / Lumpia', namaPemilik: 'Penitip Snack', hargaJual: 5000, bagianPemilik: 4500, bagianKantin: 500, stok: 14, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-22', nama: 'Nasi Uduk / Nasi Bakar', namaPemilik: 'Penitip Sarapan', hargaJual: 5000, bagianPemilik: 4500, bagianKantin: 500, stok: 15, minStok: 4, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-23', nama: 'Oreo Cheese Cake', namaPemilik: 'Penitip Dessert', hargaJual: 5000, bagianPemilik: 4500, bagianKantin: 500, stok: 10, minStok: 3, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
    { id: 'pt-24', nama: 'Mac Cheese', namaPemilik: 'Penitip Snack', hargaJual: 5000, bagianPemilik: 4500, bagianKantin: 500, stok: 12, minStok: 3, terjual: 0, dikembalikan: 0, aktif: true, updatedAt: nowIso },
  ];
}
