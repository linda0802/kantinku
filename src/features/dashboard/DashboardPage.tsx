import {
  AlertTriangle,
  ArrowRightLeft,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, Card, StatCard } from '../../components/ui';
import { formatRupiah, getLocalDateKey, getTodayIso } from '../../lib/format';
import { useDataVersion } from '../../services/dataEvents';
import { getGuruPiketAktif, getGuruPiketHariIni } from '../../services/jadwalSummary';
import { stokService } from '../../services/stokService';
import { transaksiService } from '../../services/transaksiService';
import type { RouteId } from '../../types';
import { useAuth } from '../auth/AuthContext';
import { canAccessRoute } from '../../app/navigation';

interface DashboardPageProps {
  onNavigate: (route: RouteId) => void;
}

const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user } = useAuth();
  const version = useDataVersion();
  const today = getTodayIso();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const allTrx = useMemo(() => transaksiService.getAll(), [version]);
  const kantin = useMemo(() => stokService.getProdukKantin(), [version]);
  const titipan = useMemo(
    () => stokService.getProdukTitipan().filter((p) => p.aktif),
    [version],
  );
  const piketAktif = useMemo(() => getGuruPiketAktif(now), [version, now]);
  const piketHariIni = useMemo(() => getGuruPiketHariIni(), [version]);

  const trxHariIni = useMemo(
    () => allTrx.filter((t) => t.status === 'SELESAI' && getLocalDateKey(t.tanggal) === today),
    [allTrx, today],
  );

  const totalPenjualan = trxHariIni.reduce((s, t) => s + t.total, 0);
  const totalCash = trxHariIni
    .filter((t) => t.metode === 'CASH')
    .reduce((s, t) => s + t.total, 0);
  const totalQr = trxHariIni
    .filter((t) => t.metode === 'QR')
    .reduce((s, t) => s + t.total, 0);

  const cashPct = totalPenjualan > 0 ? Math.round((totalCash / totalPenjualan) * 100) : 0;
  const qrPct = totalPenjualan > 0 ? 100 - cashPct : 0;

  const produkTersedia =
    kantin.filter((p) => p.stok > 0).length + titipan.filter((p) => p.stok > 0).length;

  const lowStockItems = useMemo(() => {
    const k = kantin
      .filter((p) => p.stok <= p.minStok)
      .map((p) => ({ id: `k-${p.id}`, nama: p.nama, tipe: 'Kantin', stok: p.stok }));
    const t = titipan
      .filter((p) => p.stok <= p.minStok)
      .map((p) => ({ id: `t-${p.id}`, nama: p.nama, tipe: 'Titipan', stok: p.stok }));
    return [...k, ...t];
  }, [kantin, titipan]);

  const chartData = useMemo(() => {
    const now = new Date(`${today}T00:00:00`);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const total = allTrx
        .filter((t) => t.status === 'SELESAI' && getLocalDateKey(t.tanggal) === iso)
        .reduce((sum, t) => sum + t.total, 0);
      return { hari: HARI_PENDEK[d.getDay()], total };
    });
  }, [allTrx, today]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { nama: string; qty: number; omzet: number }>();
    for (const t of allTrx.filter((x) => x.status === 'SELESAI')) {
      for (const item of t.items) {
        const key = `${item.tipe}:${item.produkId}`;
        const cur = map.get(key) ?? { nama: item.nama, qty: 0, omzet: 0 };
        cur.qty += item.qty;
        cur.omzet += item.subtotal;
        map.set(key, cur);
      }
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [allTrx]);

  const guruPiketLabel = piketAktif
    ? piketAktif.guruNama.split(' ').slice(0, 2).join(' ')
    : piketHariIni.length > 0
      ? 'Di luar shift'
      : 'Belum Ada';
  const guruPiketHint = piketAktif
    ? `Shift ${piketAktif.jamMulai}–${piketAktif.jamSelesai} WIB`
    : piketHariIni.length > 0
      ? `${piketHariIni.length} shift terjadwal hari ini`
      : 'Belum ada jadwal hari ini';

  return (
    <div className="space-y-5">
      {/* Hero Banner Identitas */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#04392b] via-primary to-emerald-500 text-white px-6 py-5 shadow-emerald-glow">
        <div className="absolute inset-0 bg-grid-light opacity-40 pointer-events-none" />
        <div className="absolute -right-10 -top-12 w-48 h-48 rounded-full bg-emerald-200/20 blur-2xl pointer-events-none" />
        <div className="absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-orange-400/20 blur-2xl pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100/90">
              Ringkasan Operasional · SDN Kebon Pedes 1
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Halo, {user?.nama ?? 'Guru'} 👋
            </h2>
            <p className="text-xs text-emerald-50/90">
              Pantau penjualan, transaksi Cash & QR, guru piket, serta peringatan stok kantin hari ini.
            </p>
          </div>
          {user && canAccessRoute(user, 'kasir') && (
            <Button
              variant="secondary"
              className="bg-white text-primary-dark border-0 hover:bg-emerald-50 shadow-sm shrink-0"
              leftIcon={<ShoppingCart className="w-4 h-4" />}
              onClick={() => onNavigate('kasir')}
            >
              Buka Kasir
            </Button>
          )}
        </div>
      </div>

      {/* 4 KPI Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Penjualan Hari Ini"
          value={formatRupiah(totalPenjualan)}
          hint={`${trxHariIni.length} transaksi selesai`}
          icon={<ShoppingCart className="w-5 h-5" />}
        />
        <StatCard
          label="Transaksi Hari Ini"
          value={String(trxHariIni.length)}
          hint="Otomatis dari kasir"
          icon={<ArrowRightLeft className="w-5 h-5" />}
        />
        <StatCard
          label="Produk Tersedia"
          value={String(produkTersedia)}
          hint={`${kantin.length} kantin · ${titipan.length} titipan`}
          icon={<Package className="w-5 h-5" />}
        />
        <StatCard
          label="Guru Sedang Piket"
          value={guruPiketLabel}
          hint={guruPiketHint}
          icon={<Users className="w-5 h-5" />}
          tone={piketAktif ? 'primary' : 'orange'}
        />
      </div>

      {/* Strip Cash vs QR */}
      <Card padding="sm" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-ink">Metode Pembayaran Hari Ini</span>
          <span className="text-ink-muted tabular-nums">
            Cash {cashPct}% · QR {qrPct}%
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="min-w-[96px]">
            <p className="text-[11px] text-ink-muted">Cash</p>
            <p className="text-base font-extrabold text-ink tabular-nums">
              {formatRupiah(totalCash)}
            </p>
          </div>
          <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${cashPct}%` }}
            />
            <div
              className="h-full bg-emerald-300 transition-all duration-300"
              style={{ width: `${qrPct}%` }}
            />
          </div>
          <div className="min-w-[96px] text-right">
            <p className="text-[11px] text-ink-muted">QR</p>
            <p className="text-base font-extrabold text-ink tabular-nums">
              {formatRupiah(totalQr)}
            </p>
          </div>
        </div>
      </Card>

      {/* Grafik Sederhana + Produk Terlaris */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Penjualan 7 Hari Terakhir</h2>
            <Badge tone="primary">Harian</Badge>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="kantinGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2EBE6" vertical={false} />
                <XAxis dataKey="hari" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                />
                <Tooltip
                  formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Penjualan']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2EBE6',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#kantinGreen)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Produk Terlaris</h2>
            {user && canAccessRoute(user, 'laporan') && (
              <button
                type="button"
                onClick={() => onNavigate('laporan')}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                Laporan
              </button>
            )}
          </div>
          {topProducts.length === 0 ? (
            <p className="text-xs text-ink-muted py-8 text-center">
              Belum ada data penjualan. Transaksi dari Kasir akan muncul otomatis di sini.
            </p>
          ) : (
            <div className="space-y-3">
              {topProducts.map((item, idx) => (
                <div key={`${item.nama}-${idx}`} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-primary text-white'
                          : idx === 1
                            ? 'bg-primary-soft text-primary-dark'
                            : 'bg-accent-soft text-accent-hover'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{item.nama}</p>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {item.qty} terjual
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-ink tabular-nums shrink-0">
                    {formatRupiah(item.omzet)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Alert Stok Hampir Habis (Oranye) */}
      <Card
        padding="sm"
        className={
          lowStockItems.length > 0
            ? 'bg-accent-soft/70 border-orange-200 space-y-3'
            : 'bg-primary-soft/50 border-emerald-200'
        }
      >
        {lowStockItems.length === 0 ? (
          <p className="text-xs font-semibold text-primary-dark">
            Semua stok produk dalam kondisi aman.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-accent-hover">
                <AlertTriangle className="w-4 h-4" />
                Stok Hampir Habis ({lowStockItems.length} produk)
              </div>
              {user && canAccessRoute(user, 'stok') && (
                <Button size="sm" variant="warning" onClick={() => onNavigate('stok')}>
                  Kelola Stok
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-orange-200 text-xs"
                >
                  <span className="font-semibold text-ink">{item.nama}</span>
                  <Badge tone="orange" className="tabular-nums">
                    Sisa {item.stok}
                  </Badge>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
