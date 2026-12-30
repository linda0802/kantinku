import { Eye, EyeOff, Lock, LogIn, ShieldCheck, Store, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, Card, Input, useToast } from '../../components/ui';
import { useAuth } from './AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = login(username, password);
    if (!result.ok) {
      setError(result.error ?? 'Gagal masuk ke sistem.');
      return;
    }
    toast(`Selamat datang, ${result.data?.nama ?? ''}!`, 'success');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-canvas">
      <section className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-gradient-to-br from-[#04392b] via-primary to-emerald-500 text-white p-12 flex-col justify-between">
        <div className="absolute inset-0 bg-grid-light opacity-50 pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-[440px] h-[440px] rounded-full bg-emerald-300/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 -left-20 w-[380px] h-[380px] rounded-full bg-teal-300/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-24 right-14 w-48 h-48 rounded-full bg-orange-400/18 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 -right-20 w-72 h-72 rounded-full border border-white/15 pointer-events-none" />
        <div className="absolute top-1/2 -right-32 w-96 h-96 rounded-full border border-white/10 pointer-events-none" />

        <div className="relative flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 backdrop-blur flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight leading-tight">
              Sistem Informasi Kantin
            </p>
            <p className="text-xs text-emerald-100">SDN Kebon Pedes 1 · Kabupaten Bogor</p>
          </div>
        </div>

        <div className="relative max-w-lg space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-200" />
            Terintegrasi & Mudah Digunakan Guru
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Kelola Penjualan, Stok & Kas Kantin Lebih Cepat.
          </h1>
          <p className="text-sm text-emerald-50/90 leading-relaxed">
            Satu aplikasi bersih untuk transaksi produk kantin & titipan, pencatatan kas harian,
            tutup kas otomatis, jadwal guru piket, dan laporan siap cetak.
          </p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { title: '2 Role', desc: 'Guru PJ & Piket' },
              { title: '1 Struk', desc: 'Kantin + Titipan' },
              { title: 'Otomatis', desc: 'Rekap Tutup Kas' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-sm"
              >
                <p className="text-base font-bold">{item.title}</p>
                <p className="text-[11px] text-emerald-100 mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-emerald-100/80">
          Metode RAD · React + Vite · SDN Kebon Pedes 1
        </p>
      </section>

      <section className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-base font-bold text-ink leading-tight">Sistem Informasi Kantin</p>
              <p className="text-xs text-ink-muted">SDN Kebon Pedes 1 · Kabupaten Bogor</p>
            </div>
          </div>

          <Card padding="lg" className="relative overflow-hidden space-y-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary-dark via-primary to-emerald-400" />
            <div>
              <h2 className="text-2xl font-extrabold text-ink tracking-tight">Masuk ke Sistem</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Gunakan akun Guru Penanggung Jawab atau Guru Piket.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                id="login-username"
                label="Username"
                placeholder="Masukkan username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                leftIcon={<User className="w-4 h-4" />}
              />

              <Input
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-accent-soft border border-orange-200 text-xs font-semibold text-accent-hover"
                >
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" fullWidth leftIcon={<LogIn className="w-4 h-4" />}>
                Masuk
              </Button>
            </form>
          </Card>
        </div>
      </section>
    </div>
  );
}
