import { CalendarDays, Clock, Edit3, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  SegmentedTabs,
  useToast,
} from '../../components/ui';
import { formatTanggal, getTodayIso } from '../../lib/format';
import { useDataVersion } from '../../services/dataEvents';
import { jadwalService } from '../../services/jadwalService';
import { getCurrentHHmm, isShiftActive } from '../../services/jadwalSummary';
import { settingsService } from '../../services/settingsService';
import type { JadwalPiket } from '../../types';

type ViewMode = 'harian' | 'mingguan';

function getWeekDates(refIso: string): string[] {
  const ref = new Date(`${refIso}T00:00:00`);
  const day = ref.getDay() || 7;
  const monday = new Date(ref);
  monday.setDate(ref.getDate() - (day - 1));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
}

export function JadwalPage() {
  const { toast } = useToast();
  const version = useDataVersion();
  const today = getTodayIso();

  const [now, setNow] = useState(() => new Date());
  const [mode, setMode] = useState<ViewMode>('mingguan');
  const [refDate, setRefDate] = useState(today);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JadwalPiket | null>(null);
  const [tanggal, setTanggal] = useState(today);
  const [jamMulai, setJamMulai] = useState('07:00');
  const [jamSelesai, setJamSelesai] = useState('12:00');
  const [guruId, setGuruId] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<JadwalPiket | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const jadwalList = useMemo(() => jadwalService.getAll(), [version]);
  const guruList = useMemo(() => settingsService.getUsers().filter((u) => u.aktif), [version]);

  const piketHariIni = jadwalList.filter((j) => j.tanggal === today);
  const activeShift = piketHariIni.find((j) => isShiftActive(j, now)) ?? null;
  const weekDates = useMemo(() => getWeekDates(refDate), [refDate]);
  const harianRows = jadwalList.filter((j) => j.tanggal === refDate);

  const openAdd = (date = refDate) => {
    setEditing(null);
    setTanggal(date);
    setJamMulai('07:00');
    setJamSelesai('10:00');
    setGuruId(guruList[0]?.id ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (item: JadwalPiket) => {
    setEditing(item);
    setTanggal(item.tanggal);
    setJamMulai(item.jamMulai);
    setJamSelesai(item.jamSelesai);
    setGuruId(item.guruId);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = jadwalService.save({
      id: editing?.id,
      tanggal,
      jamMulai,
      jamSelesai,
      guruId,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menyimpan jadwal.');
      return;
    }
    setModalOpen(false);
    toast(editing ? 'Jadwal piket diperbarui.' : 'Jadwal piket ditambahkan.');
  };

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden bg-gradient-to-r from-[#04392b] via-primary to-emerald-500 text-white border-0 shadow-emerald-glow flex flex-wrap items-center justify-between gap-3">
        <div className="absolute inset-0 bg-grid-light opacity-35 pointer-events-none" />
        <div className="relative space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
              Bertugas Sekarang ({formatTanggal(today, true)} · {getCurrentHHmm(now)} WIB)
            </p>
            {activeShift ? (
              <Badge tone="primary" className="bg-white/20 text-white border-white/30 bg-none">
                Aktif {activeShift.jamMulai}–{activeShift.jamSelesai}
              </Badge>
            ) : (
              <Badge tone="orange">Tidak Ada Shift Aktif</Badge>
            )}
          </div>
          <p className="text-xl font-extrabold text-white tracking-tight">
            {activeShift
              ? activeShift.guruNama
              : piketHariIni.length > 0
                ? 'Di luar jam shift terjadwal hari ini'
                : 'Belum ada guru terjadwal hari ini'}
          </p>
          {piketHariIni.length > 0 && (
            <p className="text-xs text-emerald-50/90">
              Shift hari ini:{' '}
              {piketHariIni.map((j) => `${j.guruNama} (${j.jamMulai}–${j.jamSelesai})`).join(' · ')}
            </p>
          )}
        </div>
        <Button
          variant="secondary"
          className="relative bg-white text-primary-dark border-0 hover:bg-emerald-50 shrink-0"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => openAdd(today)}
        >
          Tambah Jadwal
        </Button>
      </Card>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs<ViewMode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'harian', label: 'Harian' },
            { value: 'mingguan', label: 'Mingguan' },
          ]}
        />
        <div className="w-full sm:w-48">
          <Input
            type="date"
            value={refDate}
            onChange={(e) => setRefDate(e.target.value)}
            aria-label="Pilih tanggal referensi"
            className="h-10"
          />
        </div>
      </div>

      {mode === 'harian' ? (
        harianRows.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="w-6 h-6" />}
            title="Belum ada jadwal pada tanggal ini"
            description={`Tambahkan guru yang bertugas beserta jam mulai dan jam selesai pada ${formatTanggal(refDate, true)}.`}
            action={
              <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => openAdd(refDate)}>
                Tambah Jadwal
              </Button>
            }
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {harianRows.map((item) => {
              const active = isShiftActive(item, now);
              return (
                <Card
                  key={item.id}
                  className={`flex items-start justify-between gap-3 ${
                    active ? 'border-primary ring-1 ring-emerald-500/30' : ''
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={active ? 'primary' : 'neutral'}>
                        <Clock className="w-3 h-3" />
                        {item.jamMulai}–{item.jamSelesai}
                      </Badge>
                      {active && <Badge tone="primary">Sedang Bertugas</Badge>}
                    </div>
                    <p className="text-base font-bold text-ink">{item.guruNama}</p>
                    <p className="text-xs text-ink-muted">{formatTanggal(item.tanggal, true)}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(item)} aria-label="Edit">
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-red-50 hover:text-danger"
                      onClick={() => setDeleteTarget(item)}
                      aria-label="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {weekDates.map((iso) => {
            const rows = jadwalList.filter((j) => j.tanggal === iso);
            const isToday = iso === today;
            return (
              <Card
                key={iso}
                padding="sm"
                className={`flex flex-col gap-3 ${isToday ? 'border-primary ring-1 ring-emerald-500/30' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-ink">{formatTanggal(iso, true)}</p>
                    {isToday && <Badge tone="primary" className="mt-1">Hari Ini</Badge>}
                  </div>
                  <button
                    type="button"
                    onClick={() => openAdd(iso)}
                    aria-label={`Tambah jadwal ${iso}`}
                    className="w-7 h-7 rounded-lg bg-primary-soft text-primary flex items-center justify-center hover:bg-emerald-100 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {rows.length === 0 ? (
                  <p className="text-xs text-ink-muted py-2">Kosong</p>
                ) : (
                  <div className="space-y-1.5">
                    {rows.map((item) => {
                      const active = isShiftActive(item, now);
                      return (
                        <div
                          key={item.id}
                          className={`px-2.5 py-2 rounded-xl border text-xs space-y-1 ${
                            active
                              ? 'bg-primary-soft border-emerald-300'
                              : 'bg-canvas border-line'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-ink truncate">{item.guruNama}</span>
                            <div className="flex items-center shrink-0">
                              <button
                                type="button"
                                onClick={() => openEdit(item)}
                                className="p-1 text-ink-muted hover:text-primary cursor-pointer"
                                aria-label="Edit"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                className="p-1 text-ink-muted hover:text-danger cursor-pointer"
                                aria-label="Hapus"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[11px] text-ink-muted tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {item.jamMulai}–{item.jamSelesai}
                            </span>
                            {active && (
                              <span className="font-bold text-primary-dark">Aktif</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Jadwal Guru Piket' : 'Tambah Jadwal Guru Piket'}
        description="Sistem menolak jadwal yang bertabrakan jamnya pada tanggal yang sama."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Tanggal Piket"
            type="date"
            value={tanggal}
            onChange={(e) => {
              setTanggal(e.target.value);
              setFormError('');
            }}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Jam Mulai"
              type="time"
              value={jamMulai}
              onChange={(e) => {
                setJamMulai(e.target.value);
                setFormError('');
              }}
              required
            />
            <Input
              label="Jam Selesai"
              type="time"
              value={jamSelesai}
              onChange={(e) => {
                setJamSelesai(e.target.value);
                setFormError('');
              }}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="jadwal-guru" className="block text-xs font-semibold text-ink">
              Pilih Guru
            </label>
            <select
              id="jadwal-guru"
              value={guruId}
              onChange={(e) => setGuruId(e.target.value)}
              required
              className="w-full h-11 rounded-xl border border-line bg-white px-3.5 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-emerald-500/20"
            >
              {guruList.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nama} ({g.role === 'GURU_PJ' ? 'Guru PJ' : 'Guru Piket'})
                </option>
              ))}
            </select>
          </div>

          {formError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-accent-soft border border-orange-200 text-xs font-semibold text-accent-hover"
            >
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Jadwal</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          jadwalService.remove(deleteTarget.id);
          toast('Jadwal berhasil dihapus.');
        }}
        title="Hapus Jadwal Piket?"
        description={`Hapus jadwal ${deleteTarget?.guruNama ?? ''} (${deleteTarget?.jamMulai ?? ''}–${deleteTarget?.jamSelesai ?? ''}) pada ${deleteTarget ? formatTanggal(deleteTarget.tanggal) : ''}?`}
        confirmLabel="Hapus"
        tone="danger"
      />
    </div>
  );
}
