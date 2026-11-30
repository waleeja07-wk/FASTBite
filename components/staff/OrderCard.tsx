'use client';

import { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { CheckCircle2, Clock, Loader2, Phone, Play, Sparkles, User } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { db } from '@/lib/firebase';
import { formatPKR } from '@/lib/format';
import { Order, OrderStatus } from '@/lib/types';
import { formatTimeAgo, toMillis } from './utils';

interface OrderCardProps {
  order: Order;
  nowMs: number;
  isHighlighted?: boolean;
  onError: (message: string) => void;
}

interface ActionConfig {
  label: string;
  pendingLabel: string;
  nextStatus: OrderStatus;
  buttonClass: string;
}

const ACTION_BY_STATUS: Partial<Record<OrderStatus, ActionConfig>> = {
  placed: {
    label: 'Start preparing',
    pendingLabel: 'Starting...',
    nextStatus: 'preparing',
    buttonClass:
      'bg-primary text-onPrimary hover:bg-primaryDark focus-visible:ring-primary',
  },
  preparing: {
    label: 'Mark ready',
    pendingLabel: 'Marking ready...',
    nextStatus: 'ready',
    buttonClass:
      'bg-status-ok-text text-white hover:opacity-90 focus-visible:ring-status-ok-text',
  },
  ready: {
    label: 'Mark collected',
    pendingLabel: 'Completing...',
    nextStatus: 'collected',
    buttonClass:
      'bg-ink text-white hover:bg-ink/90 focus-visible:ring-ink',
  },
};

const CARD_TOP_ACCENT: Record<OrderStatus, string> = {
  placed: 'border-t-4 border-t-primary',
  preparing: 'border-t-4 border-t-status-wait-text',
  ready: 'border-t-4 border-t-status-ok-text',
  collected: 'border-t-4 border-t-line',
};

export function OrderCard({
  order,
  nowMs,
  isHighlighted = false,
  onError,
}: OrderCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);

  const action = ACTION_BY_STATUS[order.status];
  const createdAtMs = toMillis(order.createdAt);
  const placedAgo = formatTimeAgo(createdAtMs, nowMs);

  const handleAdvanceStatus = async () => {
    if (!action || isUpdating) return;
    setIsUpdating(true);

    try {
      const payload: Record<string, unknown> = {
        status: action.nextStatus,
      };
      if (action.nextStatus === 'ready') {
        payload.readyAt = serverTimestamp();
      }
      await updateDoc(doc(db, 'orders', order.id), payload);
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : 'Please check your connection.';
      onError(`Could not update order ${order.code}: ${detail}`);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <article
      aria-label={`Order ${order.code}`}
      className={`rounded-2xl border bg-card p-5 shadow-sm transition-all duration-500 ${
        CARD_TOP_ACCENT[order.status]
      } ${
        isHighlighted
          ? 'border-primary ring-4 ring-primary/30 bg-soft/35 shadow-md'
          : 'border-line'
      }`}
    >
      {/* Top row: Huge pickup code + payment status */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="font-heading text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {order.code}
          </span>
          {isHighlighted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-onPrimary animate-pulse">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              New
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            kind={order.paid ? 'paid' : 'unpaid'}
            className="px-3 py-1 text-sm font-semibold"
          >
            {order.paid ? 'Paid' : 'Unpaid'}
          </StatusBadge>
          {order.status === 'collected' && (
            <StatusBadge
              kind="info"
              className="px-3 py-1 text-sm font-semibold"
            >
              Collected
            </StatusBadge>
          )}
        </div>
      </div>

      {/* Customer name & phone */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-ink">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <User className="h-4 w-4 text-primary" aria-hidden="true" />
          {order.customerName}
        </span>
        {order.phone && (
          <a
            href={`tel:${order.phone}`}
            className="inline-flex items-center gap-1.5 font-medium text-muted hover:text-primary"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            {order.phone}
          </a>
        )}
      </div>

      {/* Time placed & estimated minutes */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm font-medium text-muted">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-bg px-2.5 py-1 text-ink">
          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          {placedAgo}
        </span>
        {order.estimatedMinutes > 0 && (
          <span className="rounded-lg bg-soft/60 px-2.5 py-1 text-primaryDark">
            Est. {order.estimatedMinutes} min
          </span>
        )}
      </div>

      {/* Items list */}
      <ul className="mt-4 space-y-2 border-y border-line py-3.5">
        {order.items.length > 0 ? (
          order.items.map((item, index) => (
            <li
              key={`${item.id}-${index}`}
              className="flex items-baseline justify-between gap-3 text-lg font-medium text-ink"
            >
              <span>
                <span className="font-heading font-bold text-primary">
                  {item.qty} x
                </span>{' '}
                {item.name}
              </span>
              <span className="shrink-0 text-sm font-medium text-muted">
                {formatPKR(item.price * item.qty)}
              </span>
            </li>
          ))
        ) : (
          <li className="text-base text-muted">No line items recorded</li>
        )}
      </ul>

      {/* Total in PKR */}
      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold uppercase tracking-wide text-muted">
          Total
        </span>
        <span className="font-heading text-2xl font-bold text-ink">
          {formatPKR(order.total)}
        </span>
      </div>

      {/* Single primary action button */}
      {action && (
        <button
          type="button"
          onClick={handleAdvanceStatus}
          disabled={isUpdating}
          className={`mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-heading text-lg font-semibold shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${action.buttonClass}`}
        >
          {isUpdating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>{action.pendingLabel}</span>
            </>
          ) : (
            <>
              {order.status === 'placed' ? (
                <Play className="h-5 w-5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              )}
              <span>{action.label}</span>
            </>
          )}
        </button>
      )}
    </article>
  );
}
