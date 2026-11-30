'use client';

import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatPKR } from '@/lib/format';

interface CartBarProps {
  onOpenDrawer: () => void;
}

export function CartBar({ onOpenDrawer }: CartBarProps) {
  const { count, total, estimatedMinutes } = useCart();

  if (count === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-24 left-4 right-4 z-30 md:bottom-6 md:left-24 md:right-8">
      <div className="pointer-events-auto mx-auto flex max-w-4xl items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-nav px-4 py-3 text-white shadow-xl sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-onPrimary">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-heading text-sm font-semibold sm:text-base">
                {count} {count === 1 ? 'item' : 'items'}
              </span>
              <span className="text-white/50" aria-hidden="true">
                •
              </span>
              <span className="font-heading text-base font-bold text-logoAccent sm:text-lg">
                {formatPKR(total)}
              </span>
            </div>
            <p className="truncate text-xs text-white/80 sm:text-sm">
              Estimated time: about {estimatedMinutes} min
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-primary px-4 py-2 font-heading text-sm font-semibold text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-logoAccent focus-visible:ring-offset-2 focus-visible:ring-offset-nav sm:px-5 sm:text-base"
        >
          View order
        </button>
      </div>
    </div>
  );
}
