import {
  AlertTriangle,
  CheckCircle2,
  History,
  Lock,
  QrCode,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Badge, Button, Card, EmptyState, Input, Modal, useToast } from '../../components/ui';
import { formatRupiah, formatTanggal, formatWaktu, getTodayIso } from '../../lib/format';
import { useDataVersion } from '../../services/dataEvents';
import { tutupKasService } from '../../services/tutupKasService';
import { useAuth } from '../auth/AuthContext';

export function TutupKasPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const version = useDataVersion();

  const [tanggal, setTanggal] = useState(getTodayIso());
  const [uangAktual, setUangAktual] = useState('');
  const [qrCocok, setQrCocok] = useState(true);
  const [alasan, setAlasan] = useState('');

  // Modal buka kembali khusus Guru PJ
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const summary = useMemo(() => tutupKasService.hitungRingkasan(tanggal), [tanggal, version]);
  const activeLock = useMemo(() => tutupKasService.getLock(tanggal), [tanggal, version]);
  const history = useMemo(() => tutupKasService.getAll(), [version]);
  const logs = useMemo(() => tutupKasService.getLogs(), [version]);

  const isPj = user?.role === 'GURU_PJ';
  const formLocked = Boolean(activeLock && !isPj);

  const hasInput = uangAktual.trim() !== '';
  const actualNum = hasInput ? Number(uangAktual) : 0;
  const selisih = hasInput ? actualNum - summary.uangSeharusnya : 0;
  const perluAlasan = (hasInput && selisih !== 0) || !qrCocok;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user || !hasInput) {
      toast('Masukkan jumlah uang tunai hasil hitungan.', 'warning');
      return;
    }
    const res = tutupKasService.simpan({
      tanggal,
      uangTunaiSebenarnya: actualNum,
      qrCocok,
      alasanSelisih: alasan,
      user,
    });
    if (!res.ok) {
      toast(res.error ?? 'Gagal menyimpan tutup kas.', 'error');
      return;
    }
    setUangAktual('');
    setAlasan('');
    setQrCocok(true);
    toast(
      res.data?.status === 'SESUAI'
        ? 'Tutup kas sesuai disimpan & sesi kas dikunci otomatis.'
        : 'Tutup kas disimpan dengan alasan selisih & sesi kas dikunci otomatis.',
      res.data?.status === 'SESUAI' ? 'success' : 'warning',
    );
  };

  const handleReopen = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = tutupKasService.bukaKembali(tanggal, reopenReason, user);
    if (!res.ok) {
      toast(res.error ?? 'Gagal membuka kembali sesi kas.', 'error');
      return;
    }
    setReopenOpen(false);
    setReopenReason('');
    toast('Sesi kas berhasil dibuka kembali. Aktivitas tercatat di log.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Setelah konfirmasi tutup kas, sesi kas otomatis dikunci. Hanya Guru PJ yang dapat membuka
          kembali dengan alasan wajib.
        </p>
        <div className="w-full sm:w-48">
          <Input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            aria-label="Tanggal tutup kas"
            className="h-10"
          />
        </div>
      </div>

      {/* Status Kunci Sesi */}
      {activeLock ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-accent-soft border border-orange-200">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-accent-hover">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                Sesi Kas {formatTanggal(activeLock.tanggal)} Sedang Terkunci
              </p>
              <p className="text-xs text-orange-800/90 mt-0.5">
                Ditutup oleh <strong>{activeLock.lockedByNama}</strong> pada{' '}
                {formatTanggal(activeLock.lockedAt)} · {formatWaktu(activeLock.lockedAt)}.
                {isPj
                  ? ' Anda dapat membuka kembali sesi atau menutup ulang; riwayat sebelumnya tetap tersimpan.'
                  : ' Guru Piket tidak dapat mencatat transaksi, kas, atau perubahan stok selama sesi terkunci.'}
              </p>
            </div>
          </div>
          {isPj && (
            <Button
              size="sm"
              variant="warning"
              leftIcon={<Unlock className="w-3.5 h-3.5" />}
              onClick={() => {
                setReopenReason('');
                setReopenOpen(true);
              }}
            >
              Buka Kembali Sesi
            </Button>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-primary-soft border border-emerald-200 text-xs font-semibold text-primary-dark">
          <span className="inline-flex items-center gap-2">
            <Unlock className="w-4 h-4" />
            Sesi kas {formatTanggal(tanggal)} aktif dan siap digunakan.
          </span>
          <Badge tone="primary">Terbuka</Badge>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Kiri: Otomatis Sistem */}
        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-primary-dark">
              Hasil Otomatis Sistem
            </h2>
            <Badge tone="neutral">{formatTanggal(tanggal)}</Badge>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Saldo Awal</span>
              <span className="font-semibold tabular-nums">{formatRupiah(summary.saldoAwal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Kas Masuk / Tambah Saldo</span>
              <span className="font-semibold text-primary-dark tabular-nums">
                +{formatRupiah(summary.kasMasukManual)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Penjualan Cash</span>
              <span className="font-semibold text-primary-dark tabular-nums">
                +{formatRupiah(summary.penjualanCash)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Pengeluaran Kas</span>
              <span className="font-semibold text-accent-hover tabular-nums">
                -{formatRupiah(summary.pengeluaran)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Pengambilan Uang</span>
              <span className="font-semibold text-accent-hover tabular-nums">
                -{formatRupiah(summary.pengambilan)}
              </span>
            </div>
            <div className="border-t border-line pt-3 flex items-baseline justify-between">
              <span className="font-bold text-ink">Uang Seharusnya Ada</span>
              <span className="text-2xl font-extrabold text-primary tabular-nums">
                {formatRupiah(summary.uangSeharusnya)}
              </span>
            </div>
            {summary.saldoKasTotal !== summary.uangSeharusnya && (
              <p className="text-[11px] text-ink-muted bg-canvas border border-line rounded-xl px-3 py-2 tabular-nums">
                Info: Saldo kas gabungan seluruh tanggal adalah{' '}
                <strong className="text-ink">{formatRupiah(summary.saldoKasTotal)}</strong> (terdapat
                mutasi kas pada tanggal berbeda dari {formatTanggal(tanggal)}).
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-canvas border border-line flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white border border-line flex items-center justify-center text-primary">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-ink">Total Pembayaran QR</p>
                <p className="text-[11px] text-ink-muted">Dicocokkan terpisah dari uang tunai</p>
              </div>
            </div>
            <span className="text-base font-extrabold text-ink tabular-nums">
              {formatRupiah(summary.penjualanQr)}
            </span>
          </div>
        </Card>

        {/* Kanan: Input Hitungan Guru */}
        <Card className="space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-ink">
            Hasil Hitungan Guru
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Uang Tunai Sebenarnya (Rp)"
              type="number"
              min={0}
              disabled={formLocked}
              placeholder={String(summary.uangSeharusnya)}
              value={uangAktual}
              onChange={(e) => setUangAktual(e.target.value)}
              required
            />

            <label
              className={`flex items-start gap-2.5 p-3 rounded-xl border border-line bg-canvas ${
                formLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                disabled={formLocked}
                checked={qrCocok}
                onChange={(e) => setQrCocok(e.target.checked)}
                className="mt-0.5 accent-emerald-600 w-4 h-4"
              />
              <span className="text-xs text-ink leading-relaxed">
                Total pembayaran QR (
                <strong className="tabular-nums">{formatRupiah(summary.penjualanQr)}</strong>) sudah
                cocok dengan catatan QR sebenarnya.
              </span>
            </label>

            {hasInput && !formLocked && (
              <div
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  !perluAlasan
                    ? 'bg-primary-soft border-emerald-200 text-primary-dark'
                    : 'bg-accent-soft border-orange-200 text-accent-hover'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  {!perluAlasan ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Sesuai — tidak ada selisih</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      <span>
                        {selisih !== 0 ? 'Ada perbedaan uang tunai' : 'Catatan QR belum sesuai'}
                      </span>
                    </>
                  )}
                </div>
                <span className="text-sm font-extrabold tabular-nums">
                  {selisih === 0 ? 'Rp0' : formatRupiah(selisih)}
                </span>
              </div>
            )}

            {perluAlasan && !formLocked && (
              <div className="space-y-1.5">
                <label
                  htmlFor="alasan-selisih"
                  className="block text-xs font-semibold text-accent-hover"
                >
                  Catatan Alasan Perbedaan (Wajib)
                </label>
                <textarea
                  id="alasan-selisih"
                  rows={3}
                  required
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  placeholder="Jelaskan penyebab selisih uang tunai atau perbedaan catatan QR..."
                  className="w-full rounded-xl border border-orange-300 bg-accent-soft/40 p-3 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              fullWidth
              disabled={formLocked}
              variant={perluAlasan ? 'warning' : 'primary'}
              leftIcon={<Lock className="w-4 h-4" />}
            >
              {formLocked
                ? 'Sesi Terkunci (Menunggu Guru PJ)'
                : activeLock
                  ? 'Simpan Tutup Kas Ulang'
                  : 'Konfirmasi Tutup Kas & Kunci Sesi'}
            </Button>
          </form>
        </Card>
      </div>

      {/* Riwayat Hasil Tutup Kas */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-ink">Riwayat Tutup Kas</h3>
        {history.length === 0 ? (
          <EmptyState
            icon={<Lock className="w-6 h-6" />}
            title="Belum ada riwayat tutup kas"
            description="Hasil konfirmasi tutup kas akan tersimpan di sini untuk diperiksa Guru PJ."
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-saas">
                <thead className="bg-canvas border-b border-line text-xs text-ink-muted">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">Tanggal & Oleh</th>
                    <th className="text-right font-semibold px-4 py-3">Seharusnya</th>
                    <th className="text-right font-semibold px-4 py-3">Sebenarnya</th>
                    <th className="text-right font-semibold px-4 py-3">Selisih</th>
                    <th className="text-right font-semibold px-4 py-3">QR</th>
                    <th className="text-center font-semibold px-4 py-3">Status</th>
                    <th className="text-right font-semibold px-4 py-3">Pemeriksaan PJ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {history.map((tk) => (
                    <tr key={tk.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-semibold text-ink">{formatTanggal(tk.tanggal)}</p>
                        <p className="text-[11px] text-ink-muted">
                          {tk.guruNama || '-'}
                          {tk.dibuatPada ? ` · ${formatWaktu(tk.dibuatPada)}` : ''}
                        </p>
                        {tk.alasanSelisih && (
                          <p className="text-[11px] text-accent-hover max-w-[220px] truncate">
                            Alasan: {tk.alasanSelisih}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatRupiah(tk.uangSeharusnya)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatRupiah(tk.uangTunaiSebenarnya)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold tabular-nums ${
                          tk.selisih === 0 ? 'text-primary-dark' : 'text-accent-hover'
                        }`}
                      >
                        {formatRupiah(tk.selisih)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs tabular-nums">
                        {formatRupiah(tk.penjualanQr)}{' '}
                        <span className={tk.qrCocok ? 'text-primary' : 'text-accent-hover'}>
                          ({tk.qrCocok ? 'Cocok' : 'Selisih'})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={tk.status === 'SESUAI' ? 'primary' : 'orange'}>
                          {tk.status === 'SESUAI' ? 'Sesuai' : 'Selisih'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {tk.reviewedBy ? (
                          <span className="text-xs text-primary-dark font-semibold inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {tk.reviewedBy}
                            {tk.reviewedAt ? ` · ${formatWaktu(tk.reviewedAt)}` : ''}
                          </span>
                        ) : isPj && user ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              tutupKasService.tandaiDiperiksa(tk.id, user);
                              toast('Tutup kas ditandai sudah diperiksa.');
                            }}
                          >
                            Tandai Diperiksa
                          </Button>
                        ) : (
                          <span className="text-xs text-ink-muted">Menunggu PJ</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* Log Aktivitas Sesi Kas (Tutup Kas & Pembukaan Kembali) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-ink">Riwayat Aktivitas Sesi Kas</h3>
        </div>
        {logs.length === 0 ? (
          <Card padding="sm" elevated={false} className="bg-white/70 text-xs text-ink-muted">
            Belum ada log penutupan atau pembukaan kembali sesi kas.
          </Card>
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-saas">
                <thead className="bg-canvas border-b border-line text-xs text-ink-muted">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Aktivitas</th>
                    <th className="text-left font-semibold px-4 py-2.5">Sesi Tanggal</th>
                    <th className="text-left font-semibold px-4 py-2.5">Pengguna</th>
                    <th className="text-left font-semibold px-4 py-2.5">Alasan / Catatan</th>
                    <th className="text-right font-semibold px-4 py-2.5">Waktu Aktivitas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <Badge tone={log.tipe === 'TUTUP_KAS' ? 'primary' : 'orange'}>
                          {log.tipe === 'TUTUP_KAS' ? 'Tutup Kas' : 'Buka Kembali'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-xs font-medium">
                        {formatTanggal(log.tanggal)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-xs">
                        <span className="font-semibold text-ink">{log.userNama}</span>{' '}
                        <span className="text-ink-muted">
                          ({log.role === 'GURU_PJ' ? 'Guru PJ' : 'Guru Piket'})
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-ink-muted">{log.alasan || '-'}</td>
                      <td className="px-4 py-2.5 text-right text-xs text-ink-muted whitespace-nowrap">
                        {formatTanggal(log.createdAt)} · {formatWaktu(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* Modal Buka Kembali Sesi (Khusus Guru PJ) */}
      <Modal
        open={reopenOpen}
        onClose={() => setReopenOpen(false)}
        title={`Buka Kembali Sesi Kas (${formatTanggal(tanggal)})`}
        description="Pembukaan kembali sesi akan dicatat pada log aktivitas beserta nama Anda dan waktu aktivitas."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleReopen} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="alasan-reopen" className="block text-xs font-semibold text-ink">
              Alasan Pembukaan Kembali (Wajib)
            </label>
            <textarea
              id="alasan-reopen"
              rows={3}
              required
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Contoh: Ada transaksi susulan dari guru / koreksi salah hitung"
              className="w-full rounded-xl border border-orange-300 bg-accent-soft/30 p-3 text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReopenOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="warning" leftIcon={<Unlock className="w-4 h-4" />}>
              Buka Sesi Kas
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
