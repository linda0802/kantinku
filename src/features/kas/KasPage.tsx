import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Badge, Button, Card, EmptyState, Input, Modal, useToast } from '../../components/ui';
import { SessionLockBanner } from '../../components/SessionLockBanner';
import { formatRupiah, formatTanggal, formatWaktu, getTodayIso } from '../../lib/format';
import { useDataVersion } from '../../services/dataEvents';
import { computeSaldoKas, kasService } from '../../services/kasService';
import { tutupKasService } from '../../services/tutupKasService';
import type { JenisKas, RouteId } from '../../types';
import { useAuth } from '../auth/AuthContext';

interface KasPageProps {
  onNavigate?: (route: RouteId) => void;
}

const JENIS_LABELS: Record<JenisKas, string> = {
  SALDO_AWAL: 'Saldo Awal',
  KAS_MASUK: 'Kas Masuk',
  KAS_KELUAR: 'Kas Keluar',
  PENGAMBILAN: 'Pengambilan',
};

export function KasPage({ onNavigate }: KasPageProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const version = useDataVersion();

  const [modalOpen, setModalOpen] = useState(false);
  const [jenis, setJenis] = useState<JenisKas>('KAS_KELUAR');
  const [keterangan, setKeterangan] = useState('');
  const [jumlah, setJumlah] = useState('');
  const [tanggal, setTanggal] = useState(getTodayIso());

  const mutasi = useMemo(() => kasService.getAll(), [version]);
  const saldo = useMemo(() => computeSaldoKas(mutasi), [mutasi]);
  const activeLock = useMemo(() => tutupKasService.getLock(getTodayIso()), [version]);
  const isBlocked = Boolean(user && activeLock && user.role !== 'GURU_PJ');

  const totalMasuk = mutasi
    .filter((m) => m.jenis === 'SALDO_AWAL' || m.jenis === 'KAS_MASUK')
    .reduce((s, m) => s + m.jumlah, 0);
  const totalKeluar = mutasi
    .filter((m) => m.jenis === 'KAS_KELUAR' || m.jenis === 'PENGAMBILAN')
    .reduce((s, m) => s + m.jumlah, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = kasService.addManual({
      jenis,
      keterangan,
      jumlah: Number(jumlah),
      tanggal,
      user,
    });
    if (!res.ok) {
      toast(res.error ?? 'Gagal mencatat kas.', 'error');
      return;
    }
    setModalOpen(false);
    setKeterangan('');
    setJumlah('');
    toast('Mutasi kas berhasil dicatat.');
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

      <div className="grid md:grid-cols-3 gap-4">
        <Card className="relative overflow-hidden md:col-span-2 bg-gradient-to-br from-[#04392b] via-primary to-emerald-500 text-white border-0 shadow-emerald-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="absolute inset-0 bg-grid-light opacity-35 pointer-events-none" />
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-emerald-200/20 blur-2xl pointer-events-none" />
          <div className="relative space-y-1">
            <p className="text-xs font-medium text-emerald-100 flex items-center gap-1.5">
              <Wallet className="w-4 h-4" />
              Saldo Kas Saat Ini
            </p>
            <p className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight">
              {formatRupiah(saldo)}
            </p>
            <p className="text-xs text-emerald-100/90 tabular-nums">
              Masuk {formatRupiah(totalMasuk)} · Keluar/Ambil {formatRupiah(totalKeluar)}
            </p>
          </div>
          <Button
            variant="secondary"
            disabled={isBlocked}
            className="bg-white text-primary-dark border-0 hover:bg-emerald-50 shrink-0"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setModalOpen(true)}
          >
            {isBlocked ? 'Sesi Terkunci' : 'Catat Kas'}
          </Button>
        </Card>

        <Card className="flex flex-col justify-center gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted flex items-center gap-1.5">
              <ArrowDownLeft className="w-4 h-4 text-primary" />
              Total Masuk
            </span>
            <span className="font-bold text-primary-dark tabular-nums">
              {formatRupiah(totalMasuk)}
            </span>
          </div>
          <div className="border-t border-line" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4 text-accent" />
              Total Keluar & Ambil
            </span>
            <span className="font-bold text-accent-hover tabular-nums">
              {formatRupiah(totalKeluar)}
            </span>
          </div>
        </Card>
      </div>

      {mutasi.length === 0 ? (
        <EmptyState
          icon={<Wallet className="w-6 h-6" />}
          title="Belum ada riwayat kas"
          description="Catat saldo awal, kas masuk, kas keluar, atau pengambilan uang."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm table-saas">
              <thead className="bg-canvas border-b border-line text-xs text-ink-muted">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Tanggal</th>
                  <th className="text-left font-semibold px-4 py-3">Jenis</th>
                  <th className="text-left font-semibold px-4 py-3">Keterangan</th>
                  <th className="text-center font-semibold px-4 py-3">Sumber</th>
                  <th className="text-right font-semibold px-4 py-3">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {mutasi.map((m) => {
                  const isIn = m.jenis === 'SALDO_AWAL' || m.jenis === 'KAS_MASUK';
                  return (
                    <tr key={m.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <p className="font-medium text-ink">{formatTanggal(m.tanggal)}</p>
                        <p className="text-ink-muted">{formatWaktu(m.tanggal)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={isIn ? 'primary' : 'orange'}>{JENIS_LABELS[m.jenis]}</Badge>
                      </td>
                      <td className="px-4 py-3 text-ink">{m.keterangan}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone="neutral">{m.sumber === 'AUTO_TRX' ? 'Otomatis' : 'Manual'}</Badge>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                          isIn ? 'text-primary-dark' : 'text-accent-hover'
                        }`}
                      >
                        {isIn ? '+' : '-'}
                        {formatRupiah(m.jumlah)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Transaksi Kas"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="kas-jenis" className="block text-xs font-semibold text-ink">
              Jenis Transaksi
            </label>
            <select
              id="kas-jenis"
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisKas)}
              className="w-full h-11 rounded-xl border border-line bg-white px-3.5 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="SALDO_AWAL">Saldo Awal</option>
              <option value="KAS_MASUK">Kas Masuk</option>
              <option value="KAS_KELUAR">Kas Keluar</option>
              <option value="PENGAMBILAN">Pengambilan Uang</option>
            </select>
          </div>

          <Input
            label="Tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            required
          />

          <Input
            label="Keterangan"
            placeholder="Contoh: Beli es batu / Beli plastik"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            required
          />

          <Input
            label="Jumlah (Rp)"
            type="number"
            min={1}
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
            required
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Kas</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
