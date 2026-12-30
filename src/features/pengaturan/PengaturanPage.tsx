import { KeyRound, Plus, ReceiptText, Save, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SegmentedTabs,
  useToast,
} from '../../components/ui';
import { useDataVersion } from '../../services/dataEvents';
import { settingsService } from '../../services/settingsService';
import {
  ALL_PERMISSIONS,
  PERMISSION_LABELS,
  type PermissionId,
  type PublicUser,
} from '../../types';
import { ProfilePage } from '../auth/ProfilePage';
import { ReceiptPreview } from './ReceiptPreview';

type SettingTab = 'akun' | 'struk' | 'fitur' | 'profil';

export function PengaturanPage() {
  const { toast } = useToast();
  const version = useDataVersion();

  const [tab, setTab] = useState<SettingTab>('akun');
  const users = useMemo(() => settingsService.getUsers(), [version]);
  const config = useMemo(() => settingsService.getConfig(), [version]);

  // Modal Tambah/Edit Akun
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<PublicUser | null>(null);
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [permissions, setPermissions] = useState<PermissionId[]>(['kasir', 'tutup_kas']);

  // Modal Reset Password
  const [resetTarget, setResetTarget] = useState<PublicUser | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  // State Identitas Struk (draft live preview sebelum disimpan)
  const [receiptCanteenName, setReceiptCanteenName] = useState(config.receiptCanteenName);
  const [receiptSchoolName, setReceiptSchoolName] = useState(config.receiptSchoolName);
  const [receiptSchoolAddress, setReceiptSchoolAddress] = useState(config.receiptSchoolAddress);
  const [receiptFooterText, setReceiptFooterText] = useState(config.receiptFooterText);

  const [defaultMinStok, setDefaultMinStok] = useState(String(config.defaultMinStok));

  const openCreate = () => {
    setEditingUser(null);
    setNama('');
    setUsername('');
    setPassword('');
    setPermissions(['kasir', 'tutup_kas']);
    setAccountModalOpen(true);
  };

  const openEdit = (u: PublicUser) => {
    setEditingUser(u);
    setNama(u.nama);
    setUsername(u.username);
    setPassword('');
    setPermissions([...u.permissions]);
    setAccountModalOpen(true);
  };

  const togglePermission = (perm: PermissionId) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleSaveAccount = (e: FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      const res = settingsService.updateGuruPiket({
        id: editingUser.id,
        nama,
        permissions,
      });
      if (!res.ok) {
        toast(res.error ?? 'Gagal memperbarui akun.', 'error');
        return;
      }
      toast('Akun dan hak akses Guru Piket diperbarui.');
    } else {
      const res = settingsService.createGuruPiket({
        nama,
        username,
        password,
        permissions,
      });
      if (!res.ok) {
        toast(res.error ?? 'Gagal membuat akun.', 'error');
        return;
      }
      toast('Akun Guru Piket baru berhasil dibuat.');
    }
    setAccountModalOpen(false);
  };

  const handleResetPassword = (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    const res = settingsService.resetPassword(resetTarget.id, resetPasswordVal);
    if (!res.ok) {
      toast(res.error ?? 'Gagal mereset password.', 'error');
      return;
    }
    setResetTarget(null);
    setResetPasswordVal('');
    toast(`Password ${resetTarget.nama} berhasil direset.`);
  };

  const handleSaveReceipt = (e: FormEvent) => {
    e.preventDefault();
    if (!receiptCanteenName.trim() || !receiptSchoolName.trim()) {
      toast('Nama kantin dan nama sekolah wajib diisi.', 'warning');
      return;
    }
    settingsService.updateConfig({
      receiptCanteenName: receiptCanteenName.trim(),
      receiptSchoolName: receiptSchoolName.trim(),
      receiptSchoolAddress: receiptSchoolAddress.trim(),
      receiptFooterText: receiptFooterText.trim(),
    });
    toast('Identitas struk disimpan dan berlaku untuk pencetakan berikutnya.');
  };

  const guruPiketList = users.filter((u) => u.role === 'GURU_PIKET');

  return (
    <div className="space-y-5">
      <SegmentedTabs<SettingTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'akun', label: 'Akun Guru Piket', count: guruPiketList.length },
          { value: 'struk', label: 'Identitas Struk' },
          { value: 'fitur', label: 'Fitur Tambahan' },
          { value: 'profil', label: 'Profil & Password' },
        ]}
      />

      {tab === 'akun' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              Hanya ada 2 role (Guru PJ & Guru Piket). Atur izin modul per akun Guru Piket di sini.
            </p>
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
              Tambah Guru Piket
            </Button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {guruPiketList.map((u) => (
              <Card key={u.id} className={`space-y-4 ${!u.aktif ? 'opacity-70' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar nama={u.nama} fotoUrl={u.fotoUrl} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{u.nama}</p>
                      <p className="text-xs text-ink-muted">@{u.username}</p>
                    </div>
                  </div>
                  <Badge tone={u.aktif ? 'primary' : 'danger'}>
                    {u.aktif ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Hak Akses Modul
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {u.permissions.length === 0 ? (
                      <span className="text-xs text-accent-hover">Belum ada modul diizinkan</span>
                    ) : (
                      u.permissions.map((perm) => (
                        <Badge key={perm} tone="neutral">
                          {PERMISSION_LABELS[perm]}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1 border-t border-line">
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                    onClick={() => openEdit(u)}
                  >
                    Edit & Hak Akses
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setResetTarget(u);
                      setResetPasswordVal('');
                    }}
                  >
                    Reset Password
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className={
                      u.aktif ? 'text-danger hover:bg-red-50 hover:text-danger' : 'text-primary-dark'
                    }
                    leftIcon={
                      u.aktif ? (
                        <UserX className="w-3.5 h-3.5" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={() => {
                      settingsService.toggleAktifUser(u.id);
                      toast(u.aktif ? 'Akun dinonaktifkan/diblokir.' : 'Akun diaktifkan kembali.');
                    }}
                  >
                    {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'struk' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <Card className="lg:col-span-7 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <ReceiptText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-ink">Identitas Struk Transaksi</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Perubahan langsung terlihat pada preview di samping dan berlaku untuk pencetakan
                  struk berikutnya di Kasir & Riwayat Transaksi.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveReceipt} className="space-y-4">
              <Input
                id="receipt-canteen"
                label="Nama Kantin"
                placeholder="Contoh: Kantin Sehat"
                value={receiptCanteenName}
                onChange={(e) => setReceiptCanteenName(e.target.value)}
                required
              />
              <Input
                id="receipt-school"
                label="Nama Sekolah"
                placeholder="Contoh: SDN Kebon Pedes 1"
                value={receiptSchoolName}
                onChange={(e) => setReceiptSchoolName(e.target.value)}
                required
              />
              <Input
                id="receipt-address"
                label="Alamat Sekolah"
                placeholder="Contoh: Jl. Kebon Pedes, Kabupaten Bogor"
                value={receiptSchoolAddress}
                onChange={(e) => setReceiptSchoolAddress(e.target.value)}
              />
              <div className="space-y-1.5">
                <label htmlFor="receipt-footer" className="block text-xs font-semibold text-ink">
                  Tulisan Tambahan Bagian Bawah Struk
                </label>
                <textarea
                  id="receipt-footer"
                  rows={3}
                  value={receiptFooterText}
                  onChange={(e) => setReceiptFooterText(e.target.value)}
                  placeholder="Contoh: Terima kasih atas pembeliannya."
                  className="w-full rounded-xl border border-line bg-white p-3 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" leftIcon={<Save className="w-4 h-4" />}>
                  Simpan Identitas Struk
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setReceiptCanteenName(config.receiptCanteenName);
                    setReceiptSchoolName(config.receiptSchoolName);
                    setReceiptSchoolAddress(config.receiptSchoolAddress);
                    setReceiptFooterText(config.receiptFooterText);
                  }}
                >
                  Reset Draft
                </Button>
              </div>
            </form>
          </Card>

          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <ReceiptPreview
              config={{
                receiptCanteenName,
                receiptSchoolName,
                receiptSchoolAddress,
                receiptFooterText,
              }}
            />
          </div>
        </div>
      )}

      {tab === 'fitur' && (
        <Card className="max-w-xl space-y-5">
          <div>
            <h2 className="text-base font-bold text-ink">Pengaturan Fitur Tambahan</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Aktifkan atau nonaktifkan fitur opsional sesuai kebutuhan operasional kantin.
            </p>
          </div>

          <label className="flex items-start justify-between gap-4 p-3.5 rounded-xl border border-line bg-canvas cursor-pointer">
            <div>
              <p className="text-sm font-bold text-ink">Cetak Bukti Transaksi</p>
              <p className="text-xs text-ink-muted">
                Tampilkan tombol cetak struk di Kasir dan Riwayat Transaksi.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.cetakBukti}
              onChange={(e) => {
                settingsService.updateConfig({ cetakBukti: e.target.checked });
                toast('Pengaturan cetak bukti diperbarui.');
              }}
              className="mt-1 w-4 h-4 accent-emerald-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-3.5 rounded-xl border border-line bg-canvas cursor-pointer">
            <div>
              <p className="text-sm font-bold text-ink">Foto Produk Kantin</p>
              <p className="text-xs text-ink-muted">
                Tampilkan unggah dan pratinjau foto produk di Stok dan Kasir.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.fotoProduk}
              onChange={(e) => {
                settingsService.updateConfig({ fotoProduk: e.target.checked });
                toast('Pengaturan foto produk diperbarui.');
              }}
              className="mt-1 w-4 h-4 accent-emerald-600"
            />
          </label>

          <form
            className="flex flex-col sm:flex-row sm:items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const val = Math.max(0, Math.round(Number(defaultMinStok) || 0));
              settingsService.updateConfig({ defaultMinStok: val });
              toast('Batas default stok hampir habis disimpan.');
            }}
          >
            <div className="flex-1">
              <Input
                label="Default Batas Stok Hampir Habis"
                type="number"
                min={0}
                value={defaultMinStok}
                onChange={(e) => setDefaultMinStok(e.target.value)}
              />
            </div>
            <Button type="submit">Simpan</Button>
          </form>
        </Card>
      )}

      {tab === 'profil' && <ProfilePage />}

      {/* Modal Tambah/Edit Akun */}
      <Modal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        title={editingUser ? `Edit Akun · ${editingUser.nama}` : 'Tambah Akun Guru Piket'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveAccount} className="space-y-4">
          <Input
            label="Nama Lengkap"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
          />
          {!editingUser && (
            <div className="grid sm:grid-cols-2 gap-3">
              <Input
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="contoh: rina.piket"
                required
              />
              <Input
                label="Password Awal"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 karakter"
                required
              />
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink">Checklist Hak Akses Modul</p>
            <div className="grid grid-cols-2 gap-2">
              {ALL_PERMISSIONS.map((perm) => (
                <label
                  key={perm}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-line bg-canvas text-xs font-medium cursor-pointer hover:border-emerald-300"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm)}
                    onChange={() => togglePermission(perm)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>{PERMISSION_LABELS[perm]}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAccountModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Akun</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Reset Password */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password · ${resetTarget?.nama ?? ''}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <Input
            label="Password Baru"
            type="password"
            value={resetPasswordVal}
            onChange={(e) => setResetPasswordVal(e.target.value)}
            placeholder="Minimal 6 karakter"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResetTarget(null)}>
              Batal
            </Button>
            <Button type="submit" variant="warning">
              Reset Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
