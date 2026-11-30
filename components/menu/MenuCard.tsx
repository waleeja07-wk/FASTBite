'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { useCart } from '@/context/CartContext';
import { formatPKR } from '@/lib/format';
import { MenuItem } from '@/lib/types';

interface MenuCardProps {
  item: MenuItem;
}

export function MenuCard({ item }: MenuCardProps) {
  const { items, addItem, setQty, removeItem } = useCart();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const cartEntry = items.find((entry) => entry.id === item.id);
  const qty = cartEntry?.qty ?? 0;
  const isOutOfStock = item.status === 'out_of_stock';
  const showFallback =
    !item.image || item.image.trim().length === 0 || failedImageUrl === item.image;

  const handleDecrease = () => {
    if (qty <= 1) {
      removeItem(item.id);
    } else {
      setQty(item.id, qty - 1);
    }
  };

  const renderBadge = () => {
    if (item.status === 'ready_now') {
      return <StatusBadge kind="ready">Ready now</StatusBadge>;
    }
    if (item.status === 'made_to_order') {
      return (
        <StatusBadge kind="wait">About {item.prepTimeMin} min</StatusBadge>
      );
    }
    return <StatusBadge kind="out">Out of stock</StatusBadge>;
  };

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border border-line bg-card p-3 shadow-xs transition-all sm:p-4 ${
        isOutOfStock ? 'opacity-65 grayscale-[35%]' : 'hover:shadow-sm'
      }`}
    >
      <div>
        {/* Item image or soft #FFEDD5 emoji fallback */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#FFEDD5]">
          {showFallback ? (
            <div className="flex h-full w-full items-center justify-center bg-[#FFEDD5]">
              <span className="text-5xl sm:text-6xl" aria-hidden="true">
                {item.emoji || '🍽️'}
              </span>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image}
              alt={item.name}
              onError={() => setFailedImageUrl(item.image)}
              className="h-full w-full rounded-xl object-cover"
            />
          )}
        </div>

        {/* Status badge */}
        <div className="mt-3">{renderBadge()}</div>

        {/* Name & price */}
        <h3 className="mt-2 font-heading text-base font-medium text-ink sm:text-lg">
          {item.name}
        </h3>
        <p className="mt-0.5 text-sm font-semibold text-primary sm:text-base">
          {formatPKR(item.price)}
        </p>
      </div>

      {/* Action area */}
      <div className="mt-4">
        {isOutOfStock ? (
          <button
            type="button"
            disabled
            className="flex min-h-[44px] w-full cursor-not-allowed items-center justify-center rounded-xl bg-status-neutral-bg px-4 py-2 text-sm font-medium text-status-neutral-text"
          >
            Unavailable
          </button>
        ) : qty > 0 ? (
          <div
            role="group"
            aria-label={`${item.name} quantity`}
            className="flex min-h-[44px] items-center justify-between rounded-xl border border-primary/25 bg-soft/45 px-1.5"
          >
            <button
              type="button"
              onClick={handleDecrease}
              aria-label={`Decrease ${item.name} quantity`}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-card text-ink shadow-xs transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>

            <span className="px-2 font-heading text-base font-semibold text-ink">
              {qty}
            </span>

            <button
              type="button"
              onClick={() => setQty(item.id, qty + 1)}
              aria-label={`Increase ${item.name} quantity`}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-primary text-onPrimary shadow-xs transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addItem(item)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:text-base"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        )}
      </div>
    </article>
  );
}
