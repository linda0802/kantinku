import { cn } from '../../lib/cn';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedTabsProps<T extends string> {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-white/90 border border-emerald-950/[0.08] shadow-saas backdrop-blur-sm',
        className,
      )}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5',
              active
                ? 'bg-gradient-to-b from-emerald-500 to-primary text-white shadow-emerald-glow'
                : 'text-ink-muted hover:text-primary-dark hover:bg-primary-soft',
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums',
                  active ? 'bg-white/25 text-white' : 'bg-emerald-50 text-primary-dark',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
