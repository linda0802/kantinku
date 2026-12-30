import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, EmptyState } from '../components/ui';
import type { PublicUser, RouteId } from '../types';
import { canAccessRoute } from './navigation';

interface PermissionGateProps {
  user: PublicUser;
  route: RouteId;
  onGoBack: () => void;
  children: ReactNode;
}

export function PermissionGate({ user, route, onGoBack, children }: PermissionGateProps) {
  if (canAccessRoute(user, route)) {
    return <>{children}</>;
  }

  return (
    <EmptyState
      icon={<ShieldAlert className="w-6 h-6 text-accent" />}
      title="Akses Tidak Diizinkan"
      description="Akun Anda belum memiliki izin untuk membuka modul ini. Hubungi Guru Penanggung Jawab untuk mengatur hak akses."
      action={
        <Button variant="secondary" onClick={onGoBack}>
          Kembali ke Halaman Utama
        </Button>
      }
      className="bg-accent-soft/40 border-orange-200 max-w-lg mx-auto mt-10"
    />
  );
}
