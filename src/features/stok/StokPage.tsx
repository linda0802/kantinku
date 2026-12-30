import {
  AlertTriangle,
  Camera,
  Edit3,
  History,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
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
import { SessionLockBanner } from '../../components/SessionLockBanner';
import { formatRupiah, formatTanggal, formatWaktu, getTodayIso } from '../../lib/format';
import { bagiHasilService } from '../../services/bagiHasilService';
import { useDataVersion } from '../../services/dataEvents';
import { settingsService } from '../../services/settingsService';
import { stokService } from '../../services/stokService';
import { tutupKasService } from '../../services/tutupKasService';
import type { ProdukKantin, ProdukTitipan, RouteId } from '../../types';
import { useAuth } from '../auth/AuthContext';
import { BagiHasilSection } from './BagiHasilSection';

type StokTab = 'kantin' | 'titipan';

interface StokPageProps {
  onNavigate?: (route: RouteId) => void;
}

export function StokPage({ onNavigate }: StokPageProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const version = useDataVersion();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<StokTab>('kantin');
  const [search, setSearch] = useState('');

  const config = useMemo(() => settingsService.getConfig(), [version]);
  const kantinList = useMemo(() => stokService.getProdukKantin(), [version]);
  const titipanList = useMemo(() => stokService.getProdukTitipan(), [version]);
  const bagiHasilAll = useMemo(() => bagiHasilService.hitung('semua'), [version]);
  const activeLock = useMemo(() => tutupKasService.getLock(getTodayIso()), [version]);
  const isBlocked = Boolean(user && activeLock && user.role !== 'GURU_PJ');

  const filteredKantin = useMemo(
    () =>
      kantinList.filter((p) =>
        `${p.nama} ${p.kategori}`.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [kantinList, search],
  );

  const filteredTitipan = useMemo(
    () =>
      titipanList.filter((p) =>
        `${p.nama} ${p.namaPemilik ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [titipanList, search],
  );

  const lowStockCount = useMemo(
    () =>
      kantinList.filter((p) => p.stok <= p.minStok).length +
      titipanList.filter((p) => p.aktif && p.stok <= p.minStok).length,
    [kantinList, titipanList],
  );

  // Kantin modal state
  const [kantinModalOpen, setKantinModalOpen] = useState(false);
  const [editingKantin, setEditingKantin] = useState<ProdukKantin | null>(null);
  const [kNama, setKNama] = useState('');
  const [kKategori, setKKategori] = useState('Makanan');
  const [kHarga, setKHarga] = useState('');
  const [kStok, setKStok] = useState('0');
  const [kMinStok, setKMinStok] = useState(String(config.defaultMinStok));
  const [kFoto, setKFoto] = useState<string | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<ProdukKantin | null>(null);

  // Titipan modal state
  const [titipanModalOpen, setTitipanModalOpen] = useState(false);
  const [editingTitipan, setEditingTitipan] = useState<ProdukTitipan | null>(null);
  const [tNama, setTNama] = useState('');
  const [tPemilik, setTPemilik] = useState('');
  const [tHarga, setTHarga] = useState('');
  const [tBagianPemilik, setTBagianPemilik] = useState('');
  const [tBagianKantin, setTBagianKantin] = useState('');
  const [tStok, setTStok] = useState('0');
  const [tMinStok, setTMinStok] = useState(String(config.defaultMinStok));

  // Mutasi titipan modal
  const [mutasiTarget, setMutasiTarget] = useState<ProdukTitipan | null>(null);
  const [mutasiTipe, setMutasiTipe] = useState<'MASUK' | 'KURANG' | 'KEMBALI'>('MASUK');
  const [mutasiQty, setMutasiQty] = useState('1');
  const [mutasiCatatan, setMutasiCatatan] = useState('');
  const [historyTarget, setHistoryTarget] = useState<ProdukTitipan | null>(null);

  const openAddKantin = () => {
    setEditingKantin(null);
    setKNama('');
    setKKategori('Makanan');
    setKHarga('');
    setKStok('0');
    setKMinStok(String(config.defaultMinStok));
    setKFoto(undefined);
    setKantinModalOpen(true);
  };

  const openEditKantin = (p: ProdukKantin) => {
    setEditingKantin(p);
    setKNama(p.nama);
    setKKategori(p.kategori);
    setKHarga(String(p.hargaJual));
    setKStok(String(p.stok));
    setKMinStok(String(p.minStok));
    setKFoto(p.fotoUrl);
    setKantinModalOpen(true);
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 500 * 1024) {
      toast('Foto harus berupa gambar maks. 500 KB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setKFoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const submitKantin = (e: FormEvent) => {
    e.preventDefault();
    const res = stokService.saveProdukKantin(
      {
        id: editingKantin?.id,
        nama: kNama,
        kategori: kKategori,
        hargaJual: Number(kHarga),
        stok: Number(kStok),
        minStok: Number(kMinStok),
        fotoUrl: kFoto,
      },
      user ?? undefined,
    );
    if (!res.ok) {
      toast(res.error ?? 'Gagal menyimpan produk.', 'error');
      return;
    }
    setKantinModalOpen(false);
    toast(editingKantin ? 'Produk kantin diperbarui.' : 'Produk kantin ditambahkan.');
  };

  const openAddTitipan = () => {
    setEditingTitipan(null);
    setTNama('');
    setTPemilik('');
    setTHarga('');
    setTBagianPemilik('');
    setTBagianKantin('');
    setTStok('0');
    setTMinStok(String(config.defaultMinStok));
    setTitipanModalOpen(true);
  };

  const openEditTitipan = (p: ProdukTitipan) => {
    setEditingTitipan(p);
    setTNama(p.nama);
    setTPemilik(p.namaPemilik ?? '');
    setTHarga(String(p.hargaJual));
    setTBagianPemilik(String(p.bagianPemilik));
    setTBagianKantin(String(p.bagianKantin));
    setTStok(String(p.stok));
    setTMinStok(String(p.minStok));
    setTitipanModalOpen(true);
  };

  const submitTitipan = (e: FormEvent) => {
    e.preventDefault();
    const res = stokService.saveProdukTitipan(
      {
        id: editingTitipan?.id,
        nama: tNama,
        namaPemilik: tPemilik,
        hargaJual: Number(tHarga),
        bagianPemilik: Number(tBagianPemilik),
        bagianKantin: Number(tBagianKantin),
        stok: Number(tStok),
        minStok: Number(tMinStok),
      },
      user ?? undefined,
    );
    if (!res.ok) {
      toast(res.error ?? 'Gagal menyimpan produk titipan.', 'error');
      return;
    }
    setTitipanModalOpen(false);
    toast(editingTitipan ? 'Produk titipan diperbarui.' : 'Produk titipan ditambahkan.');
  };

  const openMutasi = (p: ProdukTitipan, tipe: 'MASUK' | 'KURANG' | 'KEMBALI') => {
    setMutasiTarget(p);
    setMutasiTipe(tipe);
    setMutasiQty('1');
    setMutasiCatatan('');
  };

  const submitMutasi = (e: FormEvent) => {
    e.preventDefault();
    if (!mutasiTarget || !user) return;
    const res = stokService.mutateStokTitipan(
      {
        produkId: mutasiTarget.id,
        tipe: mutasiTipe,
        qty: Number(mutasiQty),
        catatan: mutasiCatatan,
        userId: user.id,
      },
      user,
    );
    if (!res.ok) {
      toast(res.error ?? 'Gagal mencatat mutasi.', 'error');
      return;
    }
    setMutasiTarget(null);
    toast('Stok titipan berhasil diperbarui.');
  };

  const hargaNum = Number(tHarga) || 0;
  const pemilikNum = Number(tBagianPemilik) || 0;
  const kantinNum = Number(tBagianKantin) || 0;
  const splitValid = hargaNum > 0 && pemilikNum + kantinNum === hargaNum;

  return (
    <div className="space-y-5">
      {activeLock && user && (
        <SessionLockBanner
          lock={activeLock}
          user={user}
          onOpenTutupKas={onNavigate ? () => onNavigate('tutup_kas') : undefined}
        />
      )}

      {lowStockCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-accent-soft border border-orange-200">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-accent-hover">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{lowStockCount} produk memiliki stok hampir habis dan perlu segera ditambah.</span>
          </div>
          <Badge tone="orange">Perlu Perhatian</Badge>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs<StokTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'kantin', label: 'Produk Kantin', count: kantinList.length },
            { value: 'titipan', label: 'Produk Titipan', count: titipanList.length },
          ]}
        />

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <div className="w-full sm:w-64">
            <Input
              placeholder="Cari nama produk..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10"
            />
          </div>
          <Button
            disabled={isBlocked}
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={tab === 'kantin' ? openAddKantin : openAddTitipan}
          >
            {tab === 'kantin' ? 'Tambah Kantin' : 'Tambah Titipan'}
          </Button>
        </div>
      </div>

      {tab === 'kantin' ? (
        filteredKantin.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="Belum ada produk kantin"
            description="Tambahkan makanan atau minuman milik kantin untuk mulai berjualan di kasir."
            action={
              <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openAddKantin}>
                Tambah Produk Kantin
              </Button>
            }
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm table-saas">
                <thead className="bg-canvas border-b border-line text-xs text-ink-muted">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">Produk</th>
                    <th className="text-left font-semibold px-4 py-3">Kategori</th>
                    <th className="text-right font-semibold px-4 py-3">Harga Jual</th>
                    <th className="text-center font-semibold px-4 py-3">Sisa Stok</th>
                    <th className="text-center font-semibold px-4 py-3">Atur Stok</th>
                    <th className="text-right font-semibold px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredKantin.map((p) => {
                    const low = p.stok <= p.minStok;
                    return (
                      <tr key={p.id} className="hover:bg-canvas/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {config.fotoProduk && p.fotoUrl ? (
                              <img
                                src={p.fotoUrl}
                                alt={p.nama}
                                className="w-10 h-10 rounded-xl object-cover border border-line shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-ink">{p.nama}</p>
                              <p className="text-[11px] text-ink-muted">Min. stok: {p.minStok}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-muted">{p.kategori}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatRupiah(p.hargaJual)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge tone={low ? 'orange' : 'primary'} className="tabular-nums">
                            {low ? <AlertTriangle className="w-3 h-3" /> : null}
                            {p.stok} pcs
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBlocked}
                              onClick={() => {
                                const res = stokService.adjustStokKantin(p.id, -1, user ?? undefined);
                                if (!res.ok) toast(res.error ?? 'Gagal.', 'warning');
                              }}
                              aria-label={`Kurangi stok ${p.nama}`}
                              className="w-8 h-8 rounded-lg border border-line flex items-center justify-center hover:bg-accent-soft hover:border-orange-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBlocked}
                              onClick={() => {
                                const res = stokService.adjustStokKantin(p.id, 1, user ?? undefined);
                                if (!res.ok) toast(res.error ?? 'Gagal.', 'warning');
                              }}
                              aria-label={`Tambah stok ${p.nama}`}
                              className="w-8 h-8 rounded-lg border border-line flex items-center justify-center hover:bg-primary-soft hover:border-emerald-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBlocked}
                              onClick={() => openEditKantin(p)}
                              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBlocked}
                              className="text-danger hover:bg-red-50 hover:text-danger"
                              onClick={() => setDeleteTarget(p)}
                              aria-label={`Hapus ${p.nama}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : filteredTitipan.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6 text-accent" />}
          title="Belum ada produk titipan"
          description="Catat barang titipan beserta bagian uang pemilik dan kantin agar bagi hasil tercatat otomatis."
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openAddTitipan}>
              Tambah Produk Titipan
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {user && (
            <BagiHasilSection
              report={bagiHasilAll}
              user={user}
              isBlocked={isBlocked}
              showCashFlow={false}
              showProductTable={false}
            />
          )}
          <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm table-saas">
              <thead className="bg-canvas border-b border-line text-xs text-ink-muted">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Produk Titipan</th>
                  <th className="text-right font-semibold px-4 py-3">Harga Jual</th>
                  <th className="text-right font-semibold px-4 py-3">Bagi Hasil</th>
                  <th className="text-center font-semibold px-4 py-3">Tersisa</th>
                  <th className="text-center font-semibold px-4 py-3">Terjual / Kembali</th>
                  <th className="text-right font-semibold px-4 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredTitipan.map((p) => {
                  const low = p.aktif && p.stok <= p.minStok;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-canvas/60 transition-colors ${!p.aktif ? 'opacity-60' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{p.nama}</span>
                          {!p.aktif && <Badge tone="neutral">Nonaktif</Badge>}
                        </div>
                        <p className="text-[11px] text-ink-muted">
                          Pemilik: {p.namaPemilik || '-'} · Min. stok: {p.minStok}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatRupiah(p.hargaJual)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs tabular-nums">
                        <p className="text-ink">Pemilik {formatRupiah(p.bagianPemilik)}</p>
                        <p className="text-primary-dark font-semibold">
                          Kantin {formatRupiah(p.bagianKantin)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge tone={low ? 'orange' : 'primary'} className="tabular-nums">
                          {low ? <AlertTriangle className="w-3 h-3" /> : null}
                          {p.stok} pcs
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-center text-xs tabular-nums text-ink-muted">
                        <span className="font-semibold text-ink">{p.terjual}</span> terjual ·{' '}
                        <span>{p.dikembalikan}</span> kembali
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <Button size="sm" variant="secondary" disabled={isBlocked} onClick={() => openMutasi(p, 'MASUK')}>
                            + Stok
                          </Button>
                          <Button size="sm" variant="ghost" disabled={isBlocked} onClick={() => openMutasi(p, 'KURANG')}>
                            - Kurang
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBlocked}
                            className="text-accent-hover hover:bg-accent-soft"
                            onClick={() => openMutasi(p, 'KEMBALI')}
                            leftIcon={<RotateCcw className="w-3 h-3" />}
                          >
                            Kembali
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setHistoryTarget(p)}
                            aria-label={`Riwayat ${p.nama}`}
                          >
                            <History className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" disabled={isBlocked} onClick={() => openEditTitipan(p)}>
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBlocked}
                            onClick={() => {
                              const res = stokService.toggleAktifTitipan(p.id, user ?? undefined);
                              if (!res.ok) {
                                toast(res.error ?? 'Gagal.', 'error');
                                return;
                              }
                              toast(p.aktif ? 'Produk dinonaktifkan.' : 'Produk diaktifkan.');
                            }}
                          >
                            {p.aktif ? 'Nonaktif' : 'Aktifkan'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        </div>
      )}

      {/* Modal Produk Kantin */}
      <Modal
        open={kantinModalOpen}
        onClose={() => setKantinModalOpen(false)}
        title={editingKantin ? 'Edit Produk Kantin' : 'Tambah Produk Kantin'}
      >
        <form onSubmit={submitKantin} className="space-y-4">
          <Input
            label="Nama Produk"
            value={kNama}
            onChange={(e) => setKNama(e.target.value)}
            required
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="Kategori"
              value={kKategori}
              onChange={(e) => setKKategori(e.target.value)}
              placeholder="Makanan / Minuman / Camilan"
            />
            <Input
              label="Harga Jual (Rp)"
              type="number"
              min={1}
              value={kHarga}
              onChange={(e) => setKHarga(e.target.value)}
              required
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="Jumlah Stok"
              type="number"
              min={0}
              value={kStok}
              onChange={(e) => setKStok(e.target.value)}
              required
            />
            <Input
              label="Batas Stok Hampir Habis"
              type="number"
              min={0}
              value={kMinStok}
              onChange={(e) => setKMinStok(e.target.value)}
              required
            />
          </div>

          {config.fotoProduk && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">Foto Produk (Opsional)</p>
              <div className="flex items-center gap-3">
                {kFoto && (
                  <img
                    src={kFoto}
                    alt="Preview"
                    className="w-12 h-12 rounded-xl object-cover border border-line"
                  />
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Camera className="w-3.5 h-3.5" />}
                  onClick={() => fileRef.current?.click()}
                >
                  Pilih Foto
                </Button>
                {kFoto && (
                  <Button size="sm" variant="ghost" onClick={() => setKFoto(null)}>
                    Hapus
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setKantinModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Produk Titipan */}
      <Modal
        open={titipanModalOpen}
        onClose={() => setTitipanModalOpen(false)}
        title={editingTitipan ? 'Edit Produk Titipan' : 'Tambah Produk Titipan'}
        description="Pastikan Bagian Pemilik + Bagian Kantin sama dengan Harga Jual."
      >
        <form onSubmit={submitTitipan} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="Nama Produk Titipan"
              value={tNama}
              onChange={(e) => setTNama(e.target.value)}
              required
            />
            <Input
              label="Nama Pemilik (Opsional)"
              value={tPemilik}
              onChange={(e) => setTPemilik(e.target.value)}
            />
          </div>
          <Input
            label="Harga Jual (Rp)"
            type="number"
            min={1}
            value={tHarga}
            onChange={(e) => setTHarga(e.target.value)}
            required
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="Bagian Pemilik (Rp)"
              type="number"
              min={0}
              value={tBagianPemilik}
              onChange={(e) => setTBagianPemilik(e.target.value)}
              required
            />
            <Input
              label="Bagian Kantin (Rp)"
              type="number"
              min={0}
              value={tBagianKantin}
              onChange={(e) => setTBagianKantin(e.target.value)}
              required
            />
          </div>
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold tabular-nums ${
              splitValid
                ? 'bg-primary-soft border-emerald-200 text-primary-dark'
                : 'bg-accent-soft border-orange-200 text-accent-hover'
            }`}
          >
            Total bagi hasil: {formatRupiah(pemilikNum)} + {formatRupiah(kantinNum)} ={' '}
            {formatRupiah(pemilikNum + kantinNum)} (Target: {formatRupiah(hargaNum)})
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Input
              label="Jumlah Stok Titipan"
              type="number"
              min={0}
              value={tStok}
              onChange={(e) => setTStok(e.target.value)}
              required
            />
            <Input
              label="Batas Stok Hampir Habis"
              type="number"
              min={0}
              value={tMinStok}
              onChange={(e) => setTMinStok(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setTitipanModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={!splitValid}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Mutasi Titipan */}
      <Modal
        open={Boolean(mutasiTarget)}
        onClose={() => setMutasiTarget(null)}
        title={
          mutasiTipe === 'MASUK'
            ? `Tambah Titipan · ${mutasiTarget?.nama ?? ''}`
            : mutasiTipe === 'KURANG'
              ? `Kurangi Titipan · ${mutasiTarget?.nama ?? ''}`
              : `Pengembalian Barang · ${mutasiTarget?.nama ?? ''}`
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={submitMutasi} className="space-y-4">
          <p className="text-xs text-ink-muted">
            Sisa stok saat ini: <strong className="text-ink">{mutasiTarget?.stok ?? 0} pcs</strong>
          </p>
          <Input
            label="Jumlah (pcs)"
            type="number"
            min={1}
            value={mutasiQty}
            onChange={(e) => setMutasiQty(e.target.value)}
            required
          />
          <Input
            label="Catatan (Opsional)"
            value={mutasiCatatan}
            onChange={(e) => setMutasiCatatan(e.target.value)}
            placeholder={
              mutasiTipe === 'KEMBALI' ? 'Dikembalikan ke pemilik sore hari' : 'Keterangan singkat'
            }
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMutasiTarget(null)}>
              Batal
            </Button>
            <Button type="submit" variant={mutasiTipe === 'KEMBALI' ? 'warning' : 'primary'}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Riwayat Mutasi Titipan */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={`Riwayat Barang · ${historyTarget?.nama ?? ''}`}
        maxWidthClass="max-w-lg"
      >
        {historyTarget && (() => {
          const rows = stokService.getMutasiTitipan(historyTarget.id);
          if (rows.length === 0) {
            return (
              <p className="text-sm text-ink-muted py-4 text-center">
                Belum ada catatan penambahan, pengurangan, atau pengembalian barang.
              </p>
            );
          }
          return (
            <div className="divide-y divide-line">
              {rows.map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <Badge
                      tone={m.tipe === 'MASUK' ? 'primary' : m.tipe === 'KEMBALI' ? 'orange' : 'neutral'}
                    >
                      {m.tipe}
                    </Badge>
                    <p className="text-xs text-ink-muted mt-1">
                      {formatTanggal(m.tanggal)} · {formatWaktu(m.tanggal)}
                      {m.catatan ? ` · ${m.catatan}` : ''}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums">{m.qty} pcs</span>
                </div>
              ))}
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = stokService.deleteProdukKantin(deleteTarget.id, user ?? undefined);
          if (!res.ok) {
            toast(res.error ?? 'Gagal menghapus.', 'error');
            return;
          }
          toast(`"${deleteTarget.nama}" dihapus.`);
        }}
        title="Hapus Produk Kantin?"
        description={`Produk "${deleteTarget?.nama ?? ''}" akan dihapus dari daftar stok. Riwayat transaksi sebelumnya tetap aman.`}
        confirmLabel="Hapus"
        tone="danger"
      />
    </div>
  );
}
