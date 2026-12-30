import { cn } from '../../lib/cn';
import { getInitials } from '../../lib/format';

interface AvatarProps {
  nama: string;
  fotoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-lg',
};

export function Avatar({ nama, fotoUrl, size = 'md', className }: AvatarProps) {
  if (fotoUrl) {
    return (
      <img
        src={fotoUrl}
        alt={nama}
        className={cn(
          'rounded-full object-cover border border-emerald-200 shrink-0',
          SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }
  return (
    <div
      aria-label={nama}
      className={cn(
        'rounded-full bg-primary-soft text-primary-dark border border-emerald-200 font-bold flex items-center justify-center shrink-0',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {getInitials(nama)}
    </div>
  );
}
