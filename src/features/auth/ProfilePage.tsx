import { Camera, KeyRound, Save, Trash2 } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Avatar, Badge, Button, Card, Input, useToast } from '../../components/ui';
import { PERMISSION_LABELS } from '../../types';
import { useAuth } from './AuthContext';

const MAX_PHOTO_BYTES = 500 * 1024;

export function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [nama, setNama] = useState(user?.nama ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [profileError, setProfileError] = useState('');
  const [fotoUrl, setFotoUrl] = useState<string | null | undefined>(user?.fotoUrl);

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');

  if (!user) return null;

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('File harus berupa gambar (JPG/PNG/WebP).', 'warning');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast('Ukuran foto maksimal 500 KB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    setProfileError('');
    const res = updateProfile({
      nama,
      username: user.role === 'GURU_PJ' ? username : undefined,
      fotoUrl,
    });
    if (!res.ok) {
      setProfileError(res.error ?? 'Gagal menyimpan profil.');
      return;
    }
    if (res.data) {
      setUsername(res.data.username);
    }
    toast('Profil berhasil diperbarui.', 'success');
  };

  const handleChangePassword = (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (newPassword !== confirmPassword) {
      setPwError('Konfirmasi password baru tidak cocok.');
      return;
    }
    const res = changePassword(oldPassword, newPassword);
    if (!res.ok) {
      setPwError(res.error ?? 'Gagal mengganti password.');
      return;
    }
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    toast('Password berhasil diubah.', 'success');
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6 max-w-4xl">
      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">Profil Pengguna</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Perbarui nama tampilan dan foto profil Anda.
            </p>
          </div>
          <Badge tone={user.role === 'GURU_PJ' ? 'primary' : 'neutral'}>
            {user.role === 'GURU_PJ' ? 'Guru PJ' : 'Guru Piket'}
          </Badge>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar nama={nama || user.nama} fotoUrl={fotoUrl ?? undefined} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Camera className="w-3.5 h-3.5" />}
                  onClick={() => fileRef.current?.click()}
                >
                  Ganti Foto
                </Button>
                {fotoUrl && (
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => setFotoUrl(null)}
                  >
                    Hapus
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-ink-muted">Format JPG/PNG/WebP, maks. 500 KB.</p>
            </div>
          </div>

          <Input
            id="profile-username"
            label="Username"
            value={user.role === 'GURU_PJ' ? username : user.username}
            onChange={(e) => {
              setUsername(e.target.value);
              setProfileError('');
            }}
            disabled={user.role !== 'GURU_PJ'}
            hint={
              user.role === 'GURU_PJ'
                ? 'Minimal 3 karakter tanpa spasi. Digunakan untuk login berikutnya.'
                : 'Hanya Guru Penanggung Jawab yang dapat mengubah username.'
            }
            error={profileError || undefined}
            required
          />

          <Input
            id="profile-nama"
            label="Nama Lengkap"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            required
          />

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink">Hak Akses Aktif</p>
            <div className="flex flex-wrap gap-1.5">
              {user.role === 'GURU_PJ' ? (
                <Badge tone="primary">Semua Modul + Pengaturan</Badge>
              ) : (
                user.permissions.map((perm) => (
                  <Badge key={perm} tone="neutral">
                    {PERMISSION_LABELS[perm]}
                  </Badge>
                ))
              )}
            </div>
          </div>

          <Button type="submit" leftIcon={<Save className="w-4 h-4" />}>
            Simpan Profil
          </Button>
        </form>
      </Card>

      <Card className="space-y-5">
        <div>
          <h2 className="text-base font-bold text-ink">Ganti Password</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Gunakan minimal 6 karakter untuk keamanan akun Anda.
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            id="pw-old"
            label="Password Lama"
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            autoComplete="current-password"
          />
          <Input
            id="pw-new"
            label="Password Baru"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
          />
          <Input
            id="pw-confirm"
            label="Konfirmasi Password Baru"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />

          {pwError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-accent-soft border border-orange-200 text-xs font-semibold text-accent-hover"
            >
              {pwError}
            </div>
          )}

          <Button type="submit" leftIcon={<KeyRound className="w-4 h-4" />}>
            Perbarui Password
          </Button>
        </form>
      </Card>
    </div>
  );
}
