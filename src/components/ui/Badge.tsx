import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type BadgeTone = 'primary' | 'orange' | 'neutral' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary:
    'bg-gradient-to-b from-emerald-50 to-emerald-100/80 text-primary-dark border border-emerald-200/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]',
  orange:
    'bg-gradient-to-b from-orange-50 to-orange-100/80 text-accent-hover border border-orange-200/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]',
  neutral:
    'bg-gradient-to-b from-slate-50 to-slate-100/90 text-slate-700 border border-slate-200/90',
  danger:
    'bg-gradient-to-b from-red-50 to-red-100/80 text-red-700 border border-red-200/90',
};

export function Badge({ tone = 'primary', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-[-0.01em] whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
