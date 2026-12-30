import { AlertTriangle, History, Printer, Search, XCircle } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Input,
  Modal,
  useToast,
} from '../../components/ui';
import { SessionLockBanner } from '../../components/SessionLockBanner';
import {
  formatRupiah,
  formatTanggal,
  formatWaktu,
  getLocalDateKey,
  getTodayIso,
} from '../../lib/format';
import { printReceipt } from '../../lib/printReceipt';
import { useDataVersion } from '../../services/dataEvents';
import { settingsService } from '../../services/settingsService';
import { transaksiService } from '../../services/transaksiService';
import { tutupKasService } from '../../services/tutupKasService';
import type { RouteId, Transaksi } from '../../types';
import { useAuth } from '../auth/AuthContext';

interface RiwayatPageProps {
  onNavigate?: (route: RouteId) => void;
}

export function RiwayatPage({ onNavigate }: RiwayatPageProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const version = useDataVersion();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selected, setSelected] = useState<Transaksi | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Transaksi | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const config = useMemo(() => settingsService.getConfig(), [version]);
  const allTrx = useMemo(() => transaksiService.getAll(), [version]);
  const activeLock = useMemo(() => tutupKasService.getLock(getTodayIso()), [version]);
  const isBlocked = Boolean(user && activeLock && user.role !== 'GURU_PJ');

  const filtered = useMemo(
    () =>
      allTrx.filter((t) => {
        if (dateFilter && getLocalDateKey(t.tanggal) !== dateFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        const itemsText = t.items.map((i) => i.nama).join(' ');
        return `${t.nomor} ${t.guruNama} ${itemsText}`.toLowerCase().includes(q);
      }),
    [allTrx, dateFilter, search],
  );

  const handleCancelSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!cancelTarget || !user) return;
    const res = transaksiService.batalTransaksi(cancelTarget.id, cancelReason, user);
    if (!res.ok || !res.data) {
      toast(res.error ?? 'Gagal membatalkan transaksi.', 'error');
      return;
    }
    setSelected(res.data);
    setCancelTarget(null);
    setCancelReason('');
    toast(`Transaksi ${res.data.nomor} dibatalkan. Stok & kas telah dikoreksi.`, 'warning');
  };

  return (
    <div className="space-y-5">
      {activeLock && user && (
        <SessionLockBanner
          lock={activeLock}
          user={user}
          onOpenTutupKas={onNavigate ? () => onNavigate('tutup_kas') : undefined}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Cari nomor transaksi, nama produk, atau guru..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
        <div className="flex gap-2">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter tanggal"
          />
          {dateFilter && (
            <Button variant="secondary" onClick={() => setDateFilter('')}>
              Reset
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" />}
          title="Belum ada transaksi"
          description="Transaksi yang disimpan dari halaman Kasir akan muncul otomatis di sini."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm table-saas">
              <thead className="bg-canvas border-b border-line text-xs text-ink-muted">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">No. Transaksi</th>
                  <th className="text-left font-semibold px-4 py-3">Tanggal & Waktu</th>
                  <th className="text-left font-semibold px-4 py-3">Guru</th>
                  <th className="text-left font-semibold px-4 py-3">Barang</th>
                  <th className="text-center font-semibold px-4 py-3">Metode</th>
                  <th className="text-right font-semibold px-4 py-3">Total</th>
                  <th className="text-center font-semibold px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((t) => {
                  const totalQty = t.items.reduce((sum, i) => sum + i.qty, 0);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => setSelected(t)}
                      className="hover:bg-primary-soft/40 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-bold text-primary-dark whitespace-nowrap">
                        {t.nomor}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted whitespace-nowrap">
                        <p className="text-ink font-medium">{formatTanggal(t.tanggal)}</p>
                        <p>{formatWaktu(t.tanggal)}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{t.guruNama}</td>
                      <td className="px-4 py-3 text-xs text-ink-muted max-w-[240px] truncate">
                        {totalQty} item · {t.items.map((i) => `${i.nama}×${i.qty}`).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={t.metode === 'CASH' ? 'primary' : 'neutral'}>{t.metode}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                        {formatRupiah(t.total)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={t.status === 'SELESAI' ? 'primary' : 'danger'}>
                          {t.status === 'SELESAI' ? 'Selesai' : 'Batal'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Side Drawer Detail */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.nomor ?? 'Detail Transaksi'}
      >
        {selected && (
          <div className="p-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={selected.status === 'SELESAI' ? 'primary' : 'danger'}>
                {selected.status === 'SELESAI' ? 'Selesai' : 'Dibatalkan'}
              </Badge>
              <Badge tone={selected.metode === 'CASH' ? 'primary' : 'neutral'}>
                {selected.metode}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs p-3.5 rounded-xl bg-canvas border border-line">
              <div>
                <p className="text-ink-muted">Waktu</p>
                <p className="font-semibold text-ink mt-0.5">
                  {formatTanggal(selected.tanggal)}, {formatWaktu(selected.tanggal)}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">Dilayani Oleh</p>
                <p className="font-semibold text-ink mt-0.5">{selected.guruNama}</p>
              </div>
            </div>

            {selected.status === 'DIBATALKAN' && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs space-y-1">
                <p className="font-bold text-danger flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Transaksi Dibatalkan
                </p>
                <p className="text-red-700">Alasan: {selected.alasanBatal}</p>
                <p className="text-red-600">Oleh: {selected.batalOleh}</p>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Rincian Barang
              </p>
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                {selected.items.map((item, idx) => (
                  <div key={`${item.produkId}-${idx}`} className="p-3 bg-white flex justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-ink">{item.nama}</span>
                        <Badge tone={item.tipe === 'TITIPAN' ? 'orange' : 'primary'}>
                          {item.tipe === 'TITIPAN' ? 'Titipan' : 'Kantin'}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-ink-muted tabular-nums mt-0.5">
                        {item.qty} × {formatRupiah(item.hargaSatuan)}
                        {item.tipe === 'TITIPAN'
                          ? ` · Pemilik ${formatRupiah((item.bagianPemilik ?? 0) * item.qty)} / Kantin ${formatRupiah((item.bagianKantin ?? 0) * item.qty)}`
                          : ''}
                      </p>
                    </div>
                    <span className="text-sm font-bold tabular-nums shrink-0">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-primary-soft border border-emerald-200 space-y-1.5 text-sm">
              <div className="flex justify-between font-bold text-primary-dark">
                <span>Total Pembayaran</span>
                <span className="tabular-nums text-base">{formatRupiah(selected.total)}</span>
              </div>
              {selected.metode === 'CASH' && (
                <>
                  <div className="flex justify-between text-xs text-ink-muted">
                    <span>Uang Diterima</span>
                    <span className="tabular-nums">{formatRupiah(selected.uangDiterima ?? 0)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-ink-muted">
                    <span>Kembalian</span>
                    <span className="tabular-nums">{formatRupiah(selected.kembalian ?? 0)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {config.cetakBukti && (
                <Button
                  variant="secondary"
                  fullWidth
                  leftIcon={<Printer className="w-4 h-4" />}
                  onClick={() => printReceipt(selected, config)}
                >
                  Cetak Bukti Transaksi
                </Button>
              )}
              {selected.status === 'SELESAI' && (
                <Button
                  variant="danger"
                  fullWidth
                  disabled={isBlocked}
                  leftIcon={<XCircle className="w-4 h-4" />}
                  onClick={() => {
                    setCancelTarget(selected);
                    setCancelReason('');
                  }}
                >
                  {isBlocked ? 'Sesi Terkunci (Tidak Dapat Membatalkan)' : 'Batalkan Transaksi'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Modal Wajib Alasan Pembatalan */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Batalkan ${cancelTarget?.nomor ?? ''}?`}
        description="Stok produk akan dikembalikan otomatis dan kas tunai (jika Cash) akan dikoreksi."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="alasan-batal" className="block text-xs font-semibold text-ink">
              Alasan Pembatalan (Wajib)
            </label>
            <textarea
              id="alasan-batal"
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Contoh: Salah input jumlah item oleh kasir"
              className="w-full rounded-xl border border-line p-3 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>
              Kembali
            </Button>
            <Button type="submit" variant="danger">
              Konfirmasi Batal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
