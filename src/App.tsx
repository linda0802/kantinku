import { useEffect, useState } from 'react';
import { AppShell } from './app/AppShell';
import { canAccessRoute, getDefaultRoute } from './app/navigation';
import { PermissionGate } from './app/PermissionGate';
import { ToastProvider } from './components/ui';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { ProfilePage } from './features/auth/ProfilePage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { JadwalPage } from './features/jadwal/JadwalPage';
import { KasPage } from './features/kas/KasPage';
import { KasirPage } from './features/kasir/KasirPage';
import { LaporanPage } from './features/laporan/LaporanPage';
import { PengaturanPage } from './features/pengaturan/PengaturanPage';
import { RiwayatPage } from './features/riwayat/RiwayatPage';
import { StokPage } from './features/stok/StokPage';
import { TutupKasPage } from './features/tutup-kas/TutupKasPage';
import type { RouteId } from './types';

function AuthenticatedApp() {
  const { user, logout } = useAuth();
  const [activeRoute, setActiveRoute] = useState<RouteId>(() =>
    user ? getDefaultRoute(user) : 'dashboard',
  );

  useEffect(() => {
    if (!user) return;
    if (!canAccessRoute(user, activeRoute)) {
      setActiveRoute(getDefaultRoute(user));
    }
  }, [user, activeRoute]);

  if (!user) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActiveRoute} />;
      case 'kasir':
        return <KasirPage onNavigate={setActiveRoute} />;
      case 'stok':
        return <StokPage onNavigate={setActiveRoute} />;
      case 'riwayat':
        return <RiwayatPage onNavigate={setActiveRoute} />;
      case 'laporan':
        return <LaporanPage />;
      case 'kas':
        return <KasPage onNavigate={setActiveRoute} />;
      case 'tutup_kas':
        return <TutupKasPage />;
      case 'jadwal':
        return <JadwalPage />;
      case 'pengaturan':
        return <PengaturanPage />;
      case 'profil':
        return <ProfilePage />;
      default:
        return null;
    }
  };

  return (
    <AppShell
      user={user}
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      onLogout={logout}
    >
      <PermissionGate
        user={user}
        route={activeRoute}
        onGoBack={() => setActiveRoute(getDefaultRoute(user))}
      >
        {renderPage()}
      </PermissionGate>
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </ToastProvider>
  );
}
