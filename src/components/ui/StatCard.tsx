import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  tone?: 'primary' | 'orange';
}

export function StatCard({ label, value, hint, icon, tone = 'primary' }: StatCardProps) {
  const isOrange = tone === 'orange';
  return (
    <Card className="relative overflow-hidden flex flex-col gap-3.5 group transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300/70">
      <div
        className={cn(
          'absolute -right-8 -top-8 w-28 h-28 rounded-full blur-2xl pointer-events-none transition-opacity duration-300',
          isOrange ? 'bg-orange-400/18 group-hover:opacity-100 opacity-75' : 'bg-emerald-400/18 group-hover:opacity-100 opacity-75',
        )}
      />
      <div
        className={cn(
          'absolute inset-x-0 top-0 h-[3px]',
          isOrange
            ? 'bg-gradient-to-r from-orange-400 via-accent to-amber-300'
            : 'bg-gradient-to-r from-primary-dark via-primary to-emerald-400',
        )}
      />
      <div className="relative flex items-center justify-between gap-3">
        <div
          className={cn(
            'w-11 h-11 rounded-2xl flex items-center justify-center',
            isOrange
              ? 'bg-gradient-to-br from-orange-400 to-accent text-white shadow-orange-glow'
              : 'bg-gradient-to-br from-emerald-500 to-primary-dark text-white shadow-emerald-glow',
          )}
        >
          {icon}
        </div>
        <span
          className={cn(
            'w-2 h-2 rounded-full',
            isOrange ? 'bg-accent shadow-[0_0_0_4px_rgba(249,115,22,0.16)]' : 'bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.16)]',
          )}
        />
      </div>
      <div className="relative">
        <p className="text-xs font-semibold text-ink-muted">{label}</p>
        <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums tracking-tight">
          {value}
        </p>
        {hint && <p className="mt-1 text-[11px] font-medium text-ink-muted">{hint}</p>}
      </div>
    </Card>
  );
}
