import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'warning';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-emerald-500 to-primary text-white hover:from-emerald-600 hover:to-primary-hover shadow-emerald-glow focus-visible:ring-emerald-500/40',
  secondary:
    'bg-white/95 text-ink border border-line hover:bg-primary-soft hover:border-emerald-300 hover:text-primary-dark shadow-xs focus-visible:ring-emerald-500/30',
  ghost:
    'bg-transparent text-ink-muted hover:bg-primary-soft hover:text-primary-dark focus-visible:ring-emerald-500/30',
  danger:
    'bg-gradient-to-b from-red-500 to-danger text-white hover:from-red-600 hover:to-red-700 shadow-sm shadow-red-900/20 focus-visible:ring-red-500/40',
  warning:
    'bg-gradient-to-b from-orange-400 to-accent text-white hover:from-orange-500 hover:to-accent-hover shadow-orange-glow focus-visible:ring-orange-500/40',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-150 cursor-pointer',
        'active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}
