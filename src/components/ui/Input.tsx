import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightElement,
  id,
  className,
  ...props
}: InputProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-ink tracking-[-0.01em]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-primary/70">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          className={cn(
            'w-full h-11 rounded-xl bg-white/95 border border-line text-sm text-ink placeholder:text-slate-400',
            'shadow-[inset_0_1px_2px_rgba(6,78,59,0.03)] transition-all duration-150',
            'hover:border-emerald-300/80 focus:outline-none focus:bg-white focus:border-primary focus:ring-4 focus:ring-emerald-500/12',
            'disabled:bg-slate-50/90 disabled:text-slate-400 disabled:cursor-not-allowed',
            leftIcon ? 'pl-10' : 'pl-3.5',
            rightElement ? 'pr-11' : 'pr-3.5',
            error && 'border-danger focus:border-danger focus:ring-red-500/15',
            className,
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 flex items-center">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}
