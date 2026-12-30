import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SegmentedTabs,
  useToast,
} from '../../components/ui';
import { exportLaporanExcel, exportLaporanPdf } from '../../lib/exportLaporan';
import { formatRupiah, getTodayIso } from '../../lib/format';
import { bagiHasilService } from '../../services/bagiHasilService';
import { useDataVersion } from '../../services/dataEvents';
import { buildLaporan, type PeriodeLaporan } from '../../services/laporanService';
import { tutupKasService } from '../../services/tutupKasService';
import { useAuth } from '../auth/AuthContext';
import { BagiHasilSection } from '../stok/BagiHasilSection';

export function LaporanPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const version = useDataVersion();

  const [periode, setPeriode] = useState<PeriodeLaporan>('harian');
  const [refDate, setRefDate] = useState(getTodayIso());

  const data = useMemo(() => buildLaporan(periode, refDate), [periode, refDate, version]);
  const bagiHasil = useMemo(() => bagiHasilService.hitung(periode, refDate), [periode, refDate, version]);
  const activeLock = useMemo(() => tutupKasService.getLock(getTodayIso()), [version]);
  const isBlocked = Boolean(user && activeLock && user.role !== 'GURU_PJ');

  const handlePdf = () => {
    exportLaporanPdf(data, bagiHasil);
    toast('Laporan PDF berhasil diunduh.');
  };

  const handleExcel = () => {
    exportLaporanExcel(data, bagiHasil);
    toast('Laporan Excel (.xlsx) berhasil diunduh.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <SegmentedTabs<PeriodeLaporan>
            value={periode}
            onChange={setPeriode}
            options={[
              { value: 'harian', label: 'Harian' },
              { value: 'mingguan', label: 'Mingguan' },
              { value: 'bulanan', label: 'Bulanan' },
              { value: 'tahunan', label: 'Tahunan' },
            ]}
          />
          <div className="w-full sm:w-44">
            <Input
              type="date"
              value={refDate}
              onChange={(e) => setRefDate(e.target.value)}
              aria-label="Tanggal acuan laporan"
              className="h-10"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            leftIcon={<FileText className="w-4 h-4" />}
            onClick={handlePdf}
          >
            Unduh PDF
          </Button>
          <Button
            leftIcon={<FileSpreadsheet className="w-4 h-4" />}
            onClick={handleExcel}
          >
            Unduh Excel
          </Button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs font-medium text-ink-muted">Total Penjualan</p>
          <p className="mt-1 text-2xl font-extrabold text-primary tabular-nums">
            {formatRupiah(data.totalPenjualan)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{data.jumlahTransaksi} transaksi selesai</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-ink-muted">Cash vs QR</p>
          <p className="mt-1 text-sm font-bold text-ink tabular-nums">
            Cash: {formatRupiah(data.totalCash)}
          </p>
          <p className="mt-0.5 text-sm font-bold text-primary-dark tabular-nums">
            QR: {formatRupiah(data.totalQr)}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-ink-muted">Produk Kantin Terjual</p>
          <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">
            {data.qtyKantin} <span className="text-xs font-semibold text-ink-muted">pcs</span>
          </p>
          <p className="mt-1 text-xs text-primary-dark font-semibold tabular-nums">
            {formatRupiah(data.omzetKantin)}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-ink-muted">Produk Titipan Terjual</p>
          <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">
            {data.qtyTitipan} <span className="text-xs font-semibold text-ink-muted">pcs</span>
          </p>
          <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
            Pemilik {formatRupiah(data.totalBagianPemilik)} · Kantin{' '}
            <strong className="text-primary-dark">{formatRupiah(data.totalBagianKantin)}</strong>
          </p>
        </Card>
      </div>

      {data.jumlahTransaksi === 0 ? (
        <EmptyState
          icon={<Download className="w-6 h-6" />}
          title="Belum ada transaksi pada periode ini"
          description="Pilih periode lain atau selesaikan transaksi melalui Kasir."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          <Card padding="none" className="lg:col-span-7 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">Produk Paling Laris</h2>
              <Badge tone="neutral">{data.labelPeriode}</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-saas">
                <thead className="bg-canvas text-xs text-ink-muted border-b border-line">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Produk</th>
                    <th className="text-center font-semibold px-4 py-2.5">Jenis</th>
                    <th className="text-right font-semibold px-4 py-2.5">Terjual</th>
                    <th className="text-right font-semibold px-4 py-2.5">Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.produkTerlaris.map((p, idx) => (
                    <tr key={`${p.tipe}-${p.produkId}-${idx}`}>
                      <td className="px-4 py-2.5 font-semibold text-ink">{p.nama}</td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge tone={p.tipe === 'TITIPAN' ? 'orange' : 'primary'}>{p.tipe}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{p.qty} pcs</td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums">
                        {formatRupiah(p.omzet)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card padding="none" className="lg:col-span-5 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-line">
              <h2 className="text-sm font-bold text-ink">Rekap Berdasarkan Guru</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-saas">
                <thead className="bg-canvas text-xs text-ink-muted border-b border-line">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Nama Guru</th>
                    <th className="text-center font-semibold px-4 py-2.5">Trx</th>
                    <th className="text-right font-semibold px-4 py-2.5">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.perGuru.map((g) => (
                    <tr key={g.guruId}>
                      <td className="px-4 py-2.5 font-semibold text-ink">{g.guruNama}</td>
                      <td className="px-4 py-2.5 text-center tabular-nums">{g.jumlahTransaksi}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-primary-dark tabular-nums">
                        {formatRupiah(g.totalPenjualan)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Bagi Hasil Titipan & Arus Uang Otomatis */}
      {user && (
        <div className="space-y-3 pt-2">
          <h2 className="text-base font-bold text-ink">
            Bagi Hasil Titipan & Arus Uang Otomatis
          </h2>
          <BagiHasilSection
            report={bagiHasil}
            user={user}
            isBlocked={isBlocked}
            showProductTable
            showCashFlow
          />
        </div>
      )}
    </div>
  );
}
