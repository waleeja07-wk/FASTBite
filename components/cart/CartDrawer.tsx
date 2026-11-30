'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatPKR } from '@/lib/format';
import { MenuItem } from '@/lib/types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  liveMenuById: Map<string, MenuItem>;
}

export function CartDrawer({
  isOpen,
  onClose,
  liveMenuById,
}: CartDrawerProps) {
  const { items, total, estimatedMinutes, setQty, removeItem } = useCart();

  if (!isOpen) {
    return null;
  }

  const hasUnavailableItem = items.some(
    (item) => liveMenuById.get(item.id)?.status === 'out_of_stock'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-[2px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl border border-line bg-card shadow-2xl md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-primary">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="cart-drawer-title"
              className="font-heading text-xl font-semibold text-ink"
            >
              Your order
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order drawer"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted transition-colors hover:bg-bg hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-primary">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-4 font-heading text-lg font-semibold text-ink">
              Your cart is empty
            </p>
            <p className="mt-1 text-sm text-muted">
              Add items from the menu to start your pre-order.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-onPrimary transition-colors hover:bg-primaryDark"
            >
              Browse menu
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5 py-2 sm:px-6">
              {items.map((item) => {
                const liveStatus = liveMenuById.get(item.id)?.status;
                const isItemOutOfStock = liveStatus === 'out_of_stock';

                return (
                  <li key={item.id} className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-heading text-base font-medium text-ink">
                          <span className="mr-1.5" aria-hidden="true">
                            {item.emoji}
                          </span>
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-sm text-muted">
                          {formatPKR(item.price)} each •{' '}
                          <span className="font-semibold text-ink">
                            {formatPKR(item.price * item.qty)}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name} from order`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted transition-colors hover:bg-status-out-bg hover:text-status-out-text"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {isItemOutOfStock && (
                      <div
                        role="alert"
                        className="mt-2 flex items-center gap-2 rounded-xl bg-status-out-bg px-3 py-2 text-xs font-semibold text-status-out-text"
                      >
                        <AlertTriangle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Out of stock — remove this item before proceeding.
                        </span>
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-bg px-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.qty <= 1) removeItem(item.id);
                            else setQty(item.id, item.qty - 1);
                          }}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-card text-ink shadow-xs transition-colors hover:bg-soft"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="min-w-[24px] text-center font-heading text-sm font-semibold text-ink">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={isItemOutOfStock}
                          onClick={() => setQty(item.id, item.qty + 1)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-primary text-onPrimary shadow-xs transition-colors hover:bg-primaryDark disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Footer */}
            <div className="border-t border-line bg-bg/50 px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-muted">Total</span>
                <span className="font-heading text-2xl font-bold text-primary">
                  {formatPKR(total)}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2 text-sm font-medium text-primaryDark">
                <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Estimated preparation time: about {estimatedMinutes} min
                </span>
              </div>

              {hasUnavailableItem ? (
                <button
                  type="button"
                  disabled
                  className="mt-4 flex min-h-[50px] w-full cursor-not-allowed items-center justify-center rounded-2xl bg-status-neutral-bg px-5 py-3 font-heading text-base font-semibold text-status-neutral-text"
                >
                  Remove out-of-stock items to proceed
                </button>
              ) : (
                <Link
                  href="/checkout"
                  onClick={onClose}
                  className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 font-heading text-base font-semibold text-onPrimary shadow-sm transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <span>Proceed to payment</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
