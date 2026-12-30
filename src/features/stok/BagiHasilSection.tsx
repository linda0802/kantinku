import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  QrCode,
  Wallet,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, Input, Modal, useToast } from '../../components/ui';
import { formatRupiah, formatTanggal, formatWaktu, getTodayIso } from '../../lib/format';
import {
  bagiHasilService,
  type BagiHasilPemilikRow,
  type BagiHasilReport,
} from '../../services/bagiHasilService';
import type { MetodePembayaran, PublicUser } from '../../types';

interface BagiHasilSectionProps {
  report: BagiHasilReport;
  user: PublicUser;
  isBlocked: boolean;
  showProductTable?: boolean;
  showCashFlow?: boolean;
}

export function BagiHasilSection({
  report,
  user,
  isBlocked,
  showProductTable = false,
  showCashFlow = true,
}: BagiHasilSectionProps) {
  const { toast } = useToast();

  const [payTarget, setPayTarget] = useState<BagiHasilPemilikRow | null>(null);
  const [payAllOpen, setPayAllOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<MetodePembayaran>('CASH');
  const [payNote, setPayNote] = useState('');
  const [showEmptyOwners, setShowEmptyOwners] = useState(false);

  const openPayModal = (row: BagiHasilPemilikRow) => {
    setPayTarget(row);
    setPayAmount(String(row.sisaBelumDibayar));
    setPayMethod('CASH');
    setPayNote('');
  };

  const openPayAllModal = () => {
    setPayMethod('CASH');
    setPayNote('');
    setPayAllOpen(true);
  };

  const handlePaySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const res = bagiHasilService.bayarSetoran({
      namaPemilik: payTarget.namaPemilik,
      jumlah: Number(payAmount),
      metode: payMethod,
      tanggal: getTodayIso(),
      catatan: payNote,
      user,
    });
    if (!res.ok) {
      toast(res.error ?? 'Gagal mencatat pembayaran bagi hasil.', 'error');
      return;
    }
    setPayTarget(null);
    toast(
      payMethod === 'CASH'
        ? `Setoran ke ${payTarget.namaPemilik} tersimpan & otomatis tercatat sebagai Kas Keluar.`
        : `Setoran QR ke ${payTarget.namaPemilik} tersimpan.`,
    );
  };

  const handlePayAllSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = bagiHasilService.bayarSemuaSetoran({
      metode: payMethod,
      tanggal: getTodayIso(),
      catatan: payNote,
      user,
    });
    if (!res.ok || !res.data) {
      toast(res.error ?? 'Gagal membayar semua setoran.', 'error');
      return;
    }
    setPayAllOpen(false);
    toast(
      payMethod === 'CASH'
        ? `${res.data.count} setoran (${formatRupiah(res.data.total)}) dibayar & otomatis tercatat sebagai Kas Keluar.`
        : `${res.data.count} setoran (${formatRupiah(res.data.total)}) dibayar via QR.`,
    );
  };

  const { arusUang } = report;
  const totalTidakTerjual = report.totalTersisa + report.totalDikembalikan;
  const soldOwners = report.perPemilik.filter((r) => r.qtyTerjual > 0);
  const unsoldOwners = report.perPemilik.filter((r) => r.qtyTerjual === 0);
  const unpaidOwners = soldOwners.filter((r) => r.sisaBelumDibayar > 0);
  const displayedOwners = showEmptyOwners ? report.perPemilik : soldOwners;

  return (
    <div className="space-y-4">
      {/* KPI Ringkas Bagi Hasil Titipan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <Card padding="sm">
          <p className="text-xs font-medium text-ink-muted">Titipan Terjual / Tidak Terjual</p>
          <p className="mt-1 text-xl font-extrabold text-ink tabular-nums">
            {report.totalTerjual}{' '}
            <span className="text-xs font-semibold text-ink-muted">terjual</span>
          </p>
          <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
            Sisa {report.totalTersisa} · Kembali {report.totalDikembalikan} ({totalTidakTerjual} tdk terjual)
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-ink-muted">Penambahan Uang Kantin (Titipan)</p>
          <p className="mt-1 text-xl font-extrabold text-primary tabular-nums">
            +{formatRupiah(report.totalBagianKantin)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
            Dari omzet titipan {formatRupiah(report.totalOmzetTitipan)}
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-ink-muted">Hak Pemilik (Pengeluaran)</p>
          <p className="mt-1 text-xl font-extrabold text-accent-hover tabular-nums">
            {formatRupiah(report.totalHakPemilik)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
            Dibayar {formatRupiah(report.totalSudahDibayar)} · Sisa{' '}
            <strong className="text-accent-hover">{formatRupiah(report.totalSisaBelumDibayar)}</strong>
          </p>
        </Card>

        <Card padding="sm">
          <p className="text-xs font-medium text-ink-muted">Nilai Barang Tidak Terjual</p>
          <p className="mt-1 text-xl font-extrabold text-ink tabular-nums">
            {formatRupiah(report.totalNilaiTidakTerjual)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Stok tersisa + dikembalikan ke pemilik
          </p>
        </Card>
      </div>

      {/* Ringkasan Arus Uang (Penambahan vs Pengeluaran Otomatis) */}
      {showCashFlow && (
        <Card padding="sm" className="grid md:grid-cols-3 gap-4 items-center">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary-dark flex items-center gap-1.5">
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Penambahan Uang Bersih Kantin
            </p>
            <p className="text-lg font-extrabold text-primary tabular-nums">
              +{formatRupiah(arusUang.totalPenambahanBersihKantin)}
            </p>
            <p className="text-[11px] text-ink-muted tabular-nums">
              Produk kantin {formatRupiah(arusUang.penambahanKantinSendiri)} + bagian titipan{' '}
              {formatRupiah(arusUang.penambahanBagianTitipan)}
            </p>
          </div>

          <div className="space-y-1 md:border-l md:border-line md:pl-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-accent-hover flex items-center gap-1.5">
              <ArrowUpRight className="w-3.5 h-3.5" />
              Pengeluaran Uang
            </p>
            <p className="text-lg font-extrabold text-accent-hover tabular-nums">
              -{formatRupiah(arusUang.totalPengeluaranKas)}
            </p>
            <p className="text-[11px] text-ink-muted tabular-nums">
              Setoran titipan {formatRupiah(arusUang.pengeluaranSetoranTitipan)} · Operasional{' '}
              {formatRupiah(arusUang.pengeluaranKasOperasional)} · Ambil{' '}
              {formatRupiah(arusUang.pengeluaranPengambilan)}
            </p>
          </div>

          <div className="space-y-1 md:border-l md:border-line md:pl-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              Selisih Bersih Operasional
            </p>
            <p
              className={`text-lg font-extrabold tabular-nums ${
                arusUang.saldoBersihOperasional >= 0 ? 'text-primary-dark' : 'text-accent-hover'
              }`}
            >
              {formatRupiah(arusUang.saldoBersihOperasional)}
            </p>
            <p className="text-[11px] text-ink-muted tabular-nums">
              Kewajiban titipan belum dibayar:{' '}
              <strong
                className={
                  arusUang.kewajibanTitipanBelumDibayar > 0
                    ? 'text-accent-hover'
                    : 'text-primary-dark'
                }
              >
                {formatRupiah(arusUang.kewajibanTitipanBelumDibayar)}
              </strong>
            </p>
          </div>
        </Card>
      )}

      {/* Rekap Bagi Hasil per Pemilik + Tombol Bayar Setoran Otomatis */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink">Rekap Bagi Hasil & Setoran per Pemilik</h3>
            <p className="text-[11px] text-ink-muted">
              Tombol Bayar Setoran langsung muncul otomatis setiap ada barang titipan yang terjual.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {unpaidOwners.length > 0 && (
              <Button
                size="sm"
                variant="warning"
                disabled={isBlocked}
                onClick={openPayAllModal}
              >
                Bayar Semua Setoran ({formatRupiah(report.totalSisaBelumDibayar)})
              </Button>
            )}
            <Badge tone="neutral">{report.labelPeriode}</Badge>
          </div>
        </div>

        {soldOwners.length === 0 && !showEmptyOwners ? (
          <div className="px-4 py-6 text-center space-y-2">
            <p className="text-xs text-ink-muted">
              Belum ada penjualan barang titipan. Tombol <strong>Bayar Setoran</strong> akan muncul
              otomatis begitu ada produk titipan yang terjual.
            </p>
            {unsoldOwners.length > 0 && (
              <button
                type="button"
                onClick={() => setShowEmptyOwners(true)}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                Lihat {unsoldOwners.length} pemilik yang belum ada penjualan
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm table-saas">
                <thead className="bg-canvas text-xs text-ink-muted border-b border-line">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Pemilik</th>
                    <th className="text-right font-semibold px-4 py-2.5">Setoran</th>
                    <th className="text-center font-semibold px-4 py-2.5">Terjual</th>
                    <th className="text-center font-semibold px-4 py-2.5">Tidak Terjual</th>
                    <th className="text-right font-semibold px-4 py-2.5">Bagian Kantin</th>
                    <th className="text-right font-semibold px-4 py-2.5">Hak Pemilik</th>
                    <th className="text-right font-semibold px-4 py-2.5">Dibayar / Sisa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {displayedOwners.map((row) => (
                    <tr key={row.namaPemilik} className="hover:bg-canvas/60">
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-ink">{row.namaPemilik}</p>
                        <p className="text-[11px] text-ink-muted">{row.jumlahProduk} produk</p>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {row.qtyTerjual > 0 && row.sisaBelumDibayar > 0 ? (
                          <Button
                            size="sm"
                            variant="warning"
                            disabled={isBlocked}
                            onClick={() => openPayModal(row)}
                          >
                            Bayar Setoran
                          </Button>
                        ) : row.qtyTerjual > 0 ? (
                          <Badge tone="primary">
                            <CheckCircle2 className="w-3 h-3" />
                            Lunas
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-ink-muted">Belum terjual</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                        {row.qtyTerjual} pcs
                      </td>
                      <td className="px-4 py-2.5 text-center text-xs text-ink-muted tabular-nums">
                        {row.qtyTersisa} sisa · {row.qtyDikembalikan} kembali
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-primary-dark tabular-nums">
                        +{formatRupiah(row.bagianKantin)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-ink tabular-nums">
                        {formatRupiah(row.hakPemilik)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs tabular-nums">
                        <p className="text-ink-muted">Dibayar {formatRupiah(row.sudahDibayar)}</p>
                        <p
                          className={
                            row.sisaBelumDibayar > 0
                              ? 'font-bold text-accent-hover'
                              : 'font-semibold text-primary-dark'
                          }
                        >
                          Sisa {formatRupiah(row.sisaBelumDibayar)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {unsoldOwners.length > 0 && (
              <div className="px-4 py-2 bg-canvas/60 border-t border-line flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowEmptyOwners((v) => !v)}
                  className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  {showEmptyOwners
                    ? 'Sembunyikan yang belum ada penjualan'
                    : `Tampilkan ${unsoldOwners.length} pemilik belum ada penjualan`}
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Rincian per Produk Titipan (opsional untuk Laporan) */}
      {showProductTable && (
        <Card padding="none" className="overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h3 className="text-sm font-bold text-ink">Rincian Bagi Hasil per Produk Titipan</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-canvas text-xs text-ink-muted border-b border-line">
                <tr>
                  <th className="text-left font-semibold px-4 py-2.5">Produk</th>
                  <th className="text-center font-semibold px-4 py-2.5">Terjual</th>
                  <th className="text-center font-semibold px-4 py-2.5">Sisa</th>
                  <th className="text-center font-semibold px-4 py-2.5">Kembali</th>
                  <th className="text-right font-semibold px-4 py-2.5">Omzet</th>
                  <th className="text-right font-semibold px-4 py-2.5">Hak Pemilik</th>
                  <th className="text-right font-semibold px-4 py-2.5">Bagian Kantin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {report.perProduk.map((p) => (
                  <tr key={p.produkId} className="hover:bg-canvas/60">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-ink">{p.nama}</p>
                      <p className="text-[11px] text-ink-muted">{p.namaPemilik}</p>
                    </td>
                    <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                      {p.qtyTerjual}
                    </td>
                    <td className="px-4 py-2.5 text-center tabular-nums text-ink-muted">
                      {p.qtyTersisa}
                    </td>
                    <td className="px-4 py-2.5 text-center tabular-nums text-accent-hover">
                      {p.qtyDikembalikan}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatRupiah(p.omzet)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatRupiah(p.hakPemilik)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-primary-dark tabular-nums">
                      +{formatRupiah(p.bagianKantin)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Riwayat Setoran Titipan */}
      {report.setoran.length > 0 && (
        <Card padding="none" className="overflow-hidden">
          <div className="px-4 py-3 border-b border-line">
            <h3 className="text-sm font-bold text-ink">Riwayat Pembayaran ke Pemilik Titipan</h3>
          </div>
          <div className="divide-y divide-line">
            {report.setoran.map((s) => (
              <div
                key={s.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold text-ink">{s.namaPemilik}</span>
                  <span className="text-ink-muted">
                    {' '}
                    · {formatTanggal(s.tanggal)} {formatWaktu(s.tanggal)} · oleh {s.dibayarOleh}
                    {s.catatan ? ` · ${s.catatan}` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={s.metode === 'CASH' ? 'orange' : 'neutral'}>{s.metode}</Badge>
                  <span className="font-bold text-accent-hover tabular-nums">
                    -{formatRupiah(s.jumlah)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modal Bayar Setoran per Pemilik */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Bayar Bagi Hasil · ${payTarget?.namaPemilik ?? ''}`}
        description="Jika metode Cash dipilih, uang otomatis dicatat sebagai Kas Keluar."
        maxWidthClass="max-w-md"
      >
        {payTarget && (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-accent-soft border border-orange-200 text-xs flex justify-between items-center">
              <span className="text-accent-hover font-semibold">Sisa Hak Pemilik</span>
              <span className="text-sm font-extrabold text-accent-hover tabular-nums">
                {formatRupiah(payTarget.sisaBelumDibayar)}
              </span>
            </div>

            <Input
              label="Nominal Dibayarkan (Rp)"
              type="number"
              min={1}
              max={payTarget.sisaBelumDibayar}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              required
            />

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-ink">Metode Pembayaran</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayMethod('CASH')}
                  className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    payMethod === 'CASH'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-ink-muted border-line'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  Cash (Potong Kas)
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('QR')}
                  className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    payMethod === 'QR'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-ink-muted border-line'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  QR / Transfer
                </button>
              </div>
            </div>

            <Input
              label="Catatan (Opsional)"
              placeholder="Contoh: Setoran sore ini"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={() => setPayTarget(null)}>
                Batal
              </Button>
              <Button type="submit" variant="warning">
                Simpan Pembayaran
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Bayar Semua Setoran */}
      <Modal
        open={payAllOpen}
        onClose={() => setPayAllOpen(false)}
        title="Bayar Semua Setoran Titipan"
        description={`Melunasi sisa hak ${unpaidOwners.length} pemilik sekaligus. Jika Cash, otomatis dicatat ke Kas Keluar.`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handlePayAllSubmit} className="space-y-4">
          <div className="p-3 rounded-xl bg-accent-soft border border-orange-200 text-xs space-y-1.5">
            {unpaidOwners.map((r) => (
              <div key={r.namaPemilik} className="flex justify-between">
                <span className="font-semibold text-ink">{r.namaPemilik}</span>
                <span className="font-bold text-accent-hover tabular-nums">
                  {formatRupiah(r.sisaBelumDibayar)}
                </span>
              </div>
            ))}
            <div className="border-t border-orange-200 pt-1.5 flex justify-between text-sm font-extrabold text-accent-hover">
              <span>Total Dibayarkan</span>
              <span className="tabular-nums">{formatRupiah(report.totalSisaBelumDibayar)}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-ink">Metode Pembayaran</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPayMethod('CASH')}
                className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  payMethod === 'CASH'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-ink-muted border-line'
                }`}
              >
                <Banknote className="w-4 h-4" />
                Cash (Potong Kas)
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('QR')}
                className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  payMethod === 'QR'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-ink-muted border-line'
                }`}
              >
                <QrCode className="w-4 h-4" />
                QR / Transfer
              </button>
            </div>
          </div>

          <Input
            label="Catatan (Opsional)"
            placeholder="Contoh: Pelunasan setoran hari ini"
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setPayAllOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="warning">
              Lunasi Semua
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
