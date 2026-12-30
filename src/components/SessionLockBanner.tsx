import { Lock, Unlock } from 'lucide-react';
import { Badge, Button } from './ui';
import { formatTanggal, formatWaktu } from '../lib/format';
import type { CashSessionLock, PublicUser } from '../types';

interface SessionLockBannerProps {
  lock: CashSessionLock;
  user: PublicUser;
  onOpenTutupKas?: () => void;
}

export function SessionLockBanner({ lock, user, onOpenTutupKas }: SessionLockBannerProps) {
  const isPj = user.role === 'GURU_PJ';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-accent-soft border border-orange-200">
      <div className="flex items-start gap-2.5 text-xs sm:text-sm text-accent-hover">
        <Lock className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">
            Sesi Kas {formatTanggal(lock.tanggal)} Terkunci
          </p>
          <p className="text-xs text-orange-800/90 mt-0.5">
            Ditutup oleh <strong>{lock.lockedByNama}</strong> pukul {formatWaktu(lock.lockedAt)}.{' '}
            {isPj
              ? 'Sebagai Guru PJ, Anda dapat membuka kembali sesi kas (wajib alasan) di menu Tutup Kas.'
              : 'Transaksi baru, perubahan transaksi, pencatatan kas, dan perubahan stok dinonaktifkan sampai Guru PJ membuka kembali sesi.'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone="orange">Terkunci</Badge>
        {isPj && onOpenTutupKas && (
          <Button
            size="sm"
            variant="warning"
            leftIcon={<Unlock className="w-3.5 h-3.5" />}
            onClick={onOpenTutupKas}
          >
            Buka di Tutup Kas
          </Button>
        )}
      </div>
    </div>
  );
}
