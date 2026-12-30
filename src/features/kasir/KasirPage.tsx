import {
  Banknote,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SegmentedTabs,
  useToast,
} from '../../components/ui';
import { SessionLockBanner } from '../../components/SessionLockBanner';
import { formatRupiah, getTodayIso } from '../../lib/format';
import { printReceipt } from '../../lib/printReceipt';
import { useDataVersion } from '../../services/dataEvents';
import { kasirService, type CartEntry } from '../../services/kasirService';
import { settingsService } from '../../services/settingsService';
import { stokService } from '../../services/stokService';
import { tutupKasService } from '../../services/tutupKasService';
import type { MetodePembayaran, RouteId, Transaksi } from '../../types';
import { useAuth } from '../auth/AuthContext';

interface KasirPageProps {
  onNavigate?: (route: RouteId) => void;
}

type FilterTipe = 'SEMUA' | 'KANTIN' | 'TITIPAN';

interface DisplayProduct {
  id: string;
  tipe: 'KANTIN' | 'TITIPAN';
  nama: string;
  subLabel: string;
  hargaJual: number;
  stok: number;
  minStok: number;
  fotoUrl?: string;
}

export function KasirPage({ onNavigate }: KasirPageProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const version = useDataVersion();

  const [filter, setFilter] = useState<FilterTipe>('SEMUA');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [metode, setMetode] = useState<MetodePembayaran>('CASH');
  const [uangDiterima, setUangDiterima] = useState('');
  const [successTrx, setSuccessTrx] = useState<Transaksi | null>(null);

  const config = useMemo(() => settingsService.getConfig(), [version]);
  const kantinList = useMemo(() => stokService.getProdukKantin(), [version]);
  const titipanList = useMemo(
    () => stokService.getProdukTitipan().filter((p) => p.aktif),
    [version],
  );
  const activeLock = useMemo(() => tutupKasService.getLock(getTodayIso()), [version]);
  const isBlocked = Boolean(user && activeLock && user.role !== 'GURU_PJ');

  const allProducts = useMemo<DisplayProduct[]>(() => {
    const kantin: DisplayProduct[] = kantinList.map((p) => ({
      id: p.id,
      tipe: 'KANTIN',
      nama: p.nama,
      subLabel: p.kategori,
      hargaJual: p.hargaJual,
      stok: p.stok,
      minStok: p.minStok,
      fotoUrl: config.fotoProduk ? p.fotoUrl : undefined,
    }));
    const titipan: DisplayProduct[] = titipanList.map((p) => ({
      id: p.id,
      tipe: 'TITIPAN',
      nama: p.nama,
      subLabel: p.namaPemilik ? `Titipan · ${p.namaPemilik}` : 'Titipan',
      hargaJual: p.hargaJual,
      stok: p.stok,
      minStok: p.minStok,
    }));
    return [...kantin, ...titipan];
  }, [kantinList, titipanList, config.fotoProduk]);

  const visibleProducts = useMemo(
    () =>
      allProducts.filter((p) => {
        if (filter !== 'SEMUA' && p.tipe !== filter) return false;
        return p.nama.toLowerCase().includes(search.trim().toLowerCase());
      }),
    [allProducts, filter, search],
  );

  const productMap = useMemo(() => {
    const map = new Map<string, DisplayProduct>();
    allProducts.forEach((p) => map.set(`${p.tipe}:${p.id}`, p));
    return map;
  }, [allProducts]);

  const cartDetails = useMemo(
    () =>
      cart
        .map((entry) => {
          const product = productMap.get(`${entry.tipe}:${entry.produkId}`);
          if (!product) return null;
          return { ...entry, product, subtotal: product.hargaJual * entry.qty };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [cart, productMap],
  );

  const subtotalKantin = cartDetails
    .filter((i) => i.tipe === 'KANTIN')
    .reduce((sum, i) => sum + i.subtotal, 0);
  const subtotalTitipan = cartDetails
    .filter((i) => i.tipe === 'TITIPAN')
    .reduce((sum, i) => sum + i.subtotal, 0);
  const total = subtotalKantin + subtotalTitipan;
  const totalQty = cartDetails.reduce((sum, i) => sum + i.qty, 0);

  const diterimaNum = Number(uangDiterima) || 0;
  const kembalian = metode === 'CASH' ? diterimaNum - total : 0;

  const addToCart = (product: DisplayProduct) => {
    if (product.stok <= 0) {
      toast(`Stok "${product.nama}" sedang habis.`, 'warning');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.produkId === product.id && i.tipe === product.tipe);
      if (existing) {
        if (existing.qty >= product.stok) {
          toast(`Maksimal stok "${product.nama}" adalah ${product.stok}.`, 'warning');
          return prev;
        }
        return prev.map((i) =>
          i.produkId === product.id && i.tipe === product.tipe ? { ...i, qty: i.qty + 1 } : i,
        );
      }
      return [...prev, { produkId: product.id, tipe: product.tipe, qty: 1 }];
    });
  };

  const updateQty = (entry: CartEntry, delta: number) => {
    const product = productMap.get(`${entry.tipe}:${entry.produkId}`);
    if (!product) return;
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.produkId !== entry.produkId || i.tipe !== entry.tipe) return i;
          const next = i.qty + delta;
          if (next > product.stok) {
            toast(`Stok "${product.nama}" hanya ${product.stok}.`, 'warning');
            return i;
          }
          return { ...i, qty: next };
        })
        .filter((i) => i.qty > 0),
    );
  };

  const removeItem = (entry: CartEntry) => {
    setCart((prev) =>
      prev.filter((i) => !(i.produkId === entry.produkId && i.tipe === entry.tipe)),
    );
  };

  const handleCheckout = () => {
    if (!user) return;
    const res = kasirService.checkout({
      entries: cart,
      metode,
      uangDiterima: metode === 'CASH' ? diterimaNum : undefined,
      user,
    });
    if (!res.ok || !res.data) {
      toast(res.error ?? 'Transaksi gagal disimpan.', 'error');
      return;
    }
    setSuccessTrx(res.data);
    setCart([]);
    setUangDiterima('');
    toast(`Transaksi ${res.data.nomor} berhasil disimpan!`);
  };

  return (
    <div className="space-y-4">
      {activeLock && user && (
        <SessionLockBanner
          lock={activeLock}
          user={user}
          onOpenTutupKas={onNavigate ? () => onNavigate('tutup_kas') : undefined}
        />
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
      {/* Kiri: Daftar Produk */}
      <section className="lg:col-span-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Cari nama produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
          <SegmentedTabs<FilterTipe>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'SEMUA', label: 'Semua', count: allProducts.length },
              { value: 'KANTIN', label: 'Produk Kantin', count: kantinList.length },
              { value: 'TITIPAN', label: 'Produk Titipan', count: titipanList.length },
            ]}
          />
        </div>

        {visibleProducts.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="Produk tidak ditemukan"
            description="Coba ubah kata kunci pencarian atau filter kategori produk."
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {visibleProducts.map((product) => {
              const out = product.stok <= 0;
              const low = !out && product.stok <= product.minStok;
              const inCart =
                cart.find((i) => i.produkId === product.id && i.tipe === product.tipe)?.qty ?? 0;

              return (
                <button
                  key={`${product.tipe}:${product.id}`}
                  type="button"
                  disabled={out || isBlocked}
                  onClick={() => addToCart(product)}
                  className="text-left group disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Card
                    padding="sm"
                    className={`relative overflow-hidden h-full flex flex-col justify-between gap-3 transition-all duration-200 group-hover:-translate-y-0.5 ${
                      inCart > 0
                        ? 'border-primary ring-2 ring-emerald-500/25 shadow-emerald-glow'
                        : product.tipe === 'TITIPAN'
                          ? 'group-hover:border-orange-300'
                          : 'group-hover:border-emerald-300'
                    }`}
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-[3px] ${
                        product.tipe === 'TITIPAN'
                          ? 'bg-gradient-to-r from-orange-400 to-amber-300'
                          : 'bg-gradient-to-r from-primary to-emerald-400'
                      }`}
                    />
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        {product.fotoUrl ? (
                          <img
                            src={product.fotoUrl}
                            alt={product.nama}
                            className="w-11 h-11 rounded-xl object-cover border border-line"
                          />
                        ) : (
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs ${
                              product.tipe === 'TITIPAN'
                                ? 'bg-gradient-to-br from-orange-50 to-orange-100 text-accent border border-orange-200/70'
                                : 'bg-gradient-to-br from-emerald-50 to-emerald-100 text-primary border border-emerald-200/70'
                            }`}
                          >
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                        <Badge tone={product.tipe === 'TITIPAN' ? 'orange' : 'primary'}>
                          {product.tipe === 'TITIPAN' ? 'Titipan' : 'Kantin'}
                        </Badge>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-ink leading-snug">{product.nama}</p>
                        <p className="text-[11px] text-ink-muted truncate">{product.subLabel}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-primary-dark tabular-nums">
                          {formatRupiah(product.hargaJual)}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            out || low ? 'text-accent-hover' : 'text-ink-muted'
                          }`}
                        >
                          {out ? 'Habis' : `Stok ${product.stok}`}
                        </span>
                      </div>

                      <div className="h-8 rounded-lg bg-canvas group-hover:bg-primary-soft text-primary-dark flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors">
                        <Plus className="w-3.5 h-3.5" />
                        {inCart > 0 ? `Tambah (${inCart})` : 'Tambah'}
                      </div>
                    </div>
                  </Card>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Kanan: Keranjang Belanja Sticky */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24">
        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 bg-gradient-to-r from-emerald-50/90 via-white to-white border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-primary text-white flex items-center justify-center shadow-xs">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <h2 className="text-base font-extrabold text-ink tracking-tight">Keranjang Belanja</h2>
            </div>
            <Badge tone="primary" className="tabular-nums">
              {totalQty} item
            </Badge>
          </div>
          <div className="p-5 space-y-4">

          {cartDetails.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-muted">
              Pilih produk di sebelah kiri untuk mulai mencatat pembelian.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
              {cartDetails.map((item) => (
                <div
                  key={`${item.tipe}:${item.produkId}`}
                  className="p-2.5 rounded-xl bg-canvas border border-line/80 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{item.product.nama}</p>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {formatRupiah(item.product.hargaJual)} ·{' '}
                        <span className={item.tipe === 'TITIPAN' ? 'text-accent-hover' : ''}>
                          {item.tipe === 'TITIPAN' ? 'Titipan' : 'Kantin'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      aria-label={`Hapus ${item.product.nama}`}
                      className="p-1 text-ink-muted hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 bg-white border border-line rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item, -1)}
                        className="w-7 h-7 flex items-center justify-center rounded hover:bg-canvas cursor-pointer"
                        aria-label="Kurangi"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item, 1)}
                        className="w-7 h-7 flex items-center justify-center rounded hover:bg-canvas cursor-pointer"
                        aria-label="Tambah"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-xs font-bold text-ink tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-line pt-3 space-y-3">
            <div className="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
              <span>Kantin {formatRupiah(subtotalKantin)}</span>
              <span>Titipan {formatRupiah(subtotalTitipan)}</span>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-sm font-bold text-ink">Total Pembayaran</span>
              <span className="text-2xl font-extrabold text-primary tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMetode('CASH')}
                className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  metode === 'CASH'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-ink-muted border-line hover:bg-primary-soft'
                }`}
              >
                <Banknote className="w-4 h-4" />
                Cash
              </button>
              <button
                type="button"
                onClick={() => setMetode('QR')}
                className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  metode === 'QR'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-ink-muted border-line hover:bg-primary-soft'
                }`}
              >
                <QrCode className="w-4 h-4" />
                QR
              </button>
            </div>

            {metode === 'CASH' && (
              <div className="space-y-2">
                <Input
                  label="Uang Diterima (Rp)"
                  type="number"
                  min={0}
                  placeholder={total > 0 ? String(total) : '0'}
                  value={uangDiterima}
                  onChange={(e) => setUangDiterima(e.target.value)}
                />
                {total > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {[total, 10000, 20000, 50000].map((val, idx) => (
                      <button
                        key={`${val}-${idx}`}
                        type="button"
                        onClick={() => setUangDiterima(String(val))}
                        className="px-2.5 py-1 rounded-lg bg-canvas border border-line text-[11px] font-semibold hover:bg-primary-soft hover:border-emerald-200 cursor-pointer tabular-nums"
                      >
                        {idx === 0 ? 'Uang Pas' : formatRupiah(val)}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="font-semibold text-ink-muted">Kembalian</span>
                  <span
                    className={`font-bold tabular-nums ${
                      diterimaNum > 0 && kembalian < 0 ? 'text-accent-hover' : 'text-primary-dark'
                    }`}
                  >
                    {diterimaNum > 0
                      ? kembalian < 0
                        ? `Kurang ${formatRupiah(Math.abs(kembalian))}`
                        : formatRupiah(kembalian)
                      : 'Rp0'}
                  </span>
                </div>
              </div>
            )}

            <Button
              size="lg"
              fullWidth
              disabled={isBlocked || cartDetails.length === 0 || (metode === 'CASH' && diterimaNum < total)}
              onClick={handleCheckout}
            >
              {isBlocked ? 'Sesi Kas Terkunci' : 'Selesaikan Transaksi'}
            </Button>
          </div>
          </div>
        </Card>
      </aside>
      </div>

      {/* Modal Sukses Checkout */}
      <Modal
        open={Boolean(successTrx)}
        onClose={() => setSuccessTrx(null)}
        title="Transaksi Berhasil"
        maxWidthClass="max-w-md"
      >
        {successTrx && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-primary-soft border border-emerald-200">
              <CheckCircle2 className="w-6 h-6 text-primary shrink-0" />
              <div>
                <p className="text-sm font-bold text-primary-dark">{successTrx.nomor}</p>
                <p className="text-xs text-ink-muted">
                  Stok kantin/titipan & bagi hasil telah tercatat terpisah.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">Total Pembayaran</span>
                <span className="font-bold tabular-nums">{formatRupiah(successTrx.total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Metode</span>
                <Badge tone={successTrx.metode === 'CASH' ? 'primary' : 'neutral'}>
                  {successTrx.metode}
                </Badge>
              </div>
              {successTrx.metode === 'CASH' && (
                <>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Uang Diterima</span>
                    <span className="tabular-nums">
                      {formatRupiah(successTrx.uangDiterima ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Kembalian</span>
                    <span className="font-bold text-primary-dark tabular-nums">
                      {formatRupiah(successTrx.kembalian ?? 0)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {config.cetakBukti && (
                <Button
                  variant="secondary"
                  leftIcon={<Printer className="w-4 h-4" />}
                  onClick={() => printReceipt(successTrx, config)}
                >
                  Cetak Bukti
                </Button>
              )}
              <Button onClick={() => setSuccessTrx(null)}>Selesai</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
