import { Utensils } from 'lucide-react';

interface LogoProps {
  compact?: boolean;
  theme?: 'light' | 'dark';
  className?: string;
}

export function Logo({ compact = false, theme = 'light', className = '' }: LogoProps) {
  const isDark = theme === 'dark';

  return (
    <span className={`inline-flex items-center gap-2 font-heading font-semibold ${className}`}>
      <span
        className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${
          isDark ? 'bg-primary text-onPrimary' : 'bg-soft text-primary'
        }`}
        aria-hidden="true"
      >
        <Utensils className="h-4 w-4" />
      </span>
      {!compact && (
        <span className="text-lg tracking-tight">
          <span className={isDark ? 'text-white' : 'text-ink'}>FAST</span>
          <span className={isDark ? 'text-logoAccent' : 'text-primary'}>Bite</span>
        </span>
      )}
    </span>
  );
}
