import { Calendar, LogOut, Menu, Store, UserCircle2 } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Avatar, Badge, ConfirmDialog, Drawer } from '../components/ui';
import { cn } from '../lib/cn';
import { formatTanggal, getTodayIso } from '../lib/format';
import { useDataVersion } from '../services/dataEvents';
import { getGuruPiketAktif, getGuruPiketHariIni } from '../services/jadwalSummary';
import type { PublicUser, RouteId } from '../types';
import { getVisibleNavItems, ROUTE_TITLES } from './navigation';

interface AppShellProps {
  user: PublicUser;
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  user,
  activeRoute,
  onNavigate,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const version = useDataVersion();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const visibleNav = getVisibleNavItems(user);
  const piketAktif = useMemo(() => getGuruPiketAktif(now), [version, now]);
  const piketHariIni = useMemo(() => getGuruPiketHariIni(), [version]);
  const labelPiket = piketAktif
    ? `${piketAktif.guruNama.split(' ').slice(0, 2).join(' ')} (${piketAktif.jamMulai}–${piketAktif.jamSelesai})`
    : piketHariIni.length > 0
      ? 'Di luar jam shift'
      : 'Belum dijadwalkan';

  const handleSelectRoute = (route: RouteId) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="relative flex flex-col h-full bg-gradient-to-b from-white via-white to-emerald-50/45">
      <div className="h-[72px] px-5 flex items-center gap-3.5 border-b border-line/80 shrink-0 bg-gradient-to-r from-emerald-50/70 to-white">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 via-primary to-primary-dark text-white flex items-center justify-center shadow-emerald-glow shrink-0">
          <Store className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-primary-dark truncate leading-tight tracking-tight">
            SI Kantin
          </p>
          <p className="text-[11px] font-medium text-ink-muted truncate">SDN Kebon Pedes 1</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu utama">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted/80">
          Menu Utama
        </p>
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectRoute(item.id)}
              className={cn(
                'relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer group',
                active
                  ? 'bg-gradient-to-r from-primary via-emerald-600 to-emerald-500 text-white shadow-emerald-glow'
                  : 'text-ink-muted hover:bg-emerald-50/90 hover:text-primary-dark',
              )}
            >
              <span
                className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center transition-colors shrink-0',
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-canvas text-ink-muted group-hover:bg-white group-hover:text-primary',
                )}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="truncate">{item.label}</span>
              {active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/90 shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-line/80 space-y-1.5 shrink-0 bg-white/80 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => handleSelectRoute('profil')}
          className={cn(
            'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-left border transition-all cursor-pointer',
            activeRoute === 'profil'
              ? 'bg-primary-soft border-emerald-200 text-primary-dark'
              : 'bg-white border-line/80 hover:border-emerald-200 hover:bg-emerald-50/50 text-ink',
          )}
        >
          <Avatar nama={user.nama} fotoUrl={user.fotoUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold truncate">{user.nama}</p>
            <p className="text-[11px] text-ink-muted truncate">
              {user.role === 'GURU_PJ' ? 'Guru Penanggung Jawab' : 'Guru Piket'}
            </p>
          </div>
          <UserCircle2 className="w-4 h-4 text-ink-muted shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-red-50 hover:text-danger transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-grid-soft">
      <aside className="hidden lg:block w-[256px] shrink-0 border-r border-emerald-950/[0.08] shadow-[4px_0_24px_-18px_rgba(6,78,59,0.25)] sticky top-0 h-screen z-20">
        {sidebarContent}
      </aside>

      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        side="left"
        widthClass="w-[272px]"
      >
        {sidebarContent}
      </Drawer>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[72px] sticky top-0 z-30 surface-glass border-b border-emerald-950/[0.07] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-xl bg-white border border-line text-ink hover:bg-primary-soft hover:border-emerald-300 cursor-pointer shadow-xs"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block w-1.5 h-5 rounded-full bg-gradient-to-b from-emerald-400 to-primary shrink-0" />
                <h1 className="text-lg sm:text-xl font-extrabold text-ink truncate tracking-tight">
                  {ROUTE_TITLES[activeRoute]}
                </h1>
              </div>
              <p className="hidden sm:block text-[11px] font-medium text-ink-muted truncate pl-3.5">
                Sistem Informasi Kantin · SDN Kebon Pedes 1 · Kabupaten Bogor
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Badge tone="neutral" className="hidden md:inline-flex py-1.5 px-3 shadow-xs">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              {formatTanggal(getTodayIso(), true)}
            </Badge>
            <Badge
              tone={piketAktif ? 'primary' : 'orange'}
              className="hidden sm:inline-flex py-1.5 px-3 shadow-xs"
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  piketAktif ? 'bg-emerald-500 animate-pulse' : 'bg-accent',
                )}
              />
              Piket: {labelPiket}
            </Badge>
            <button
              type="button"
              onClick={() => handleSelectRoute('profil')}
              className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-white border border-line shadow-xs hover:border-emerald-300 transition-colors cursor-pointer"
            >
              <Avatar nama={user.nama} fotoUrl={user.fotoUrl} size="sm" />
              <span className="hidden xl:inline text-xs font-bold text-ink max-w-[140px] truncate">
                {user.nama}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={onLogout}
        title="Keluar dari Sistem?"
        description="Sesi Anda pada perangkat ini akan diakhiri. Anda dapat masuk kembali kapan saja menggunakan username dan password."
        confirmLabel="Ya, Keluar"
        tone="danger"
      />
    </div>
  );
}
