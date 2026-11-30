'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { ArrowLeft, CheckCircle2, Clock, PackageCheck, SearchX } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { OrderStepper } from '@/components/tracking/OrderStepper';
import { OrderTrackingSkeleton } from '@/components/tracking/OrderTrackingSkeleton';
import { ReadyModal } from '@/components/tracking/ReadyModal';
import { db } from '@/lib/firebase';
import { formatPKR } from '@/lib/format';
import type { Order, OrderItem, OrderStatus, PaymentMethod } from '@/lib/types';

const DEFAULT_TITLE = 'FASTBite — FAST NUCES Peshawar Cafe';

function normalizeStatus(value: unknown): OrderStatus {
  if (value === 'placed' || value === 'preparing' || value === 'ready' || value === 'collected') {
    return value;
  }
  return 'placed';
}

function normalizePaymentMethod(value: unknown): PaymentMethod {
  if (value === 'jazzcash' || value === 'easypaisa' || value === 'card') {
    return value;
  }
  return 'cash' as PaymentMethod;
}

function formatPaymentLabel(method: PaymentMethod): string {
  if (method === 'jazzcash') return 'JazzCash';
  if (method === 'easypaisa') return 'EasyPaisa';
  if (method === 'card') return 'Card';
  return 'Counter';
}

function toTimestampMillis(value: unknown): number | null {
  if (!value) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (typeof value === 'object') {
    const maybeTs = value as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      return maybeTs.toDate().getTime();
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000;
    }
  }
  return null;
}

function computeRemainingMinutes(estimatedMinutes: number, createdAt: unknown, nowMs: number): number {
  const createdMs = toTimestampMillis(createdAt);
  if (createdMs === null) {
    return Math.max(0, Math.round(estimatedMinutes));
  }
  const elapsedWholeMinutes = Math.floor(Math.max(0, nowMs - createdMs) / 60000);
  return Math.max(0, Math.round(estimatedMinutes) - elapsedWholeMinutes);
}

export function OrderTracker({ orderId }: { orderId: string }) {
  const trimmedOrderId = orderId.trim();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(trimmedOrderId.length > 0);
  const [notFound, setNotFound] = useState(trimmedOrderId.length === 0);
  const [showReadyModal, setShowReadyModal] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const prevStatusRef = useRef<OrderStatus | null>(null);
  const readyDismissedRef = useRef(false);
  const originalTitleRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof document !== 'undefined' && originalTitleRef.current === null) {
      originalTitleRef.current = document.title || DEFAULT_TITLE;
    }
  }, []);

  useEffect(() => {
    if (trimmedOrderId.length === 0) {
      return;
    }

    prevStatusRef.current = null;
    readyDismissedRef.current = false;

    const orderRef = doc(db, 'orders', trimmedOrderId);
    const unsubscribe = onSnapshot(
      orderRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setOrder(null);
          setNotFound(true);
          setLoading(false);
          return;
        }

        const data = snapshot.data();
        const rawItems = Array.isArray(data.items) ? data.items : [];
        const items: OrderItem[] = rawItems
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            id: typeof item.id === 'string' ? item.id : `item-${idx}`,
            name: typeof item.name === 'string' ? item.name : 'Menu item',
            price: Number.isFinite(Number(item.price)) ? Number(item.price) : 0,
            qty: Number.isFinite(Number(item.qty)) ? Math.max(1, Number(item.qty)) : 1,
          }));

        const nextStatus = normalizeStatus(data.status);
        const nextOrder: Order = {
          id: snapshot.id,
          code: typeof data.code === 'string' && data.code.trim() ? data.code.trim() : snapshot.id.slice(0, 4).toUpperCase(),
          customerName: typeof data.customerName === 'string' && data.customerName.trim() ? data.customerName.trim() : 'Student',
          phone: typeof data.phone === 'string' ? data.phone : '',
          items,
          total: Number.isFinite(Number(data.total)) ? Number(data.total) : 0,
          estimatedMinutes: Number.isFinite(Number(data.estimatedMinutes)) ? Number(data.estimatedMinutes) : 10,
          status: nextStatus,
          paid: Boolean(data.paid),
          paymentMethod: normalizePaymentMethod(data.paymentMethod),
          createdAt: data.createdAt,
          readyAt: data.readyAt,
        };

        const previousStatus = prevStatusRef.current;
        const transitionedToReady =
          nextStatus === 'ready' && (previousStatus === null || previousStatus !== 'ready');

        if (transitionedToReady && !readyDismissedRef.current) {
          setShowReadyModal(true);
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate([200, 100, 200]);
          }
          if (typeof document !== 'undefined') {
            document.title = 'Your order is ready!';
          }
        } else if (nextStatus === 'collected') {
          setShowReadyModal(false);
          if (typeof document !== 'undefined' && originalTitleRef.current) {
            document.title = originalTitleRef.current;
          }
        }

        if (nextStatus === 'preparing') {
          setNowMs(Date.now());
        }

        prevStatusRef.current = nextStatus;
        setOrder(nextOrder);
        setNotFound(false);
        setLoading(false);
      },
      () => {
        setOrder(null);
        setNotFound(true);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
      if (typeof document !== 'undefined' && originalTitleRef.current) {
        document.title = originalTitleRef.current;
      }
    };
  }, [trimmedOrderId]);

  useEffect(() => {
    if (order?.status !== 'preparing') return;

    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [order?.status]);

  const handleDismissReady = useCallback(() => {
    readyDismissedRef.current = true;
    setShowReadyModal(false);
  }, []);

  if (loading) {
    return <OrderTrackingSkeleton />;
  }

  if (notFound || !order) {
    return (
      <div className="mx-auto max-w-xl">
        <section className="rounded-2xl border border-line bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-primary">
            <SearchX className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-ink">
            Order not found
          </h1>
          <p className="mt-2 text-sm text-muted">
            We could not find an order with that link. Double-check your order link or place a new order from the menu.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Order more food</span>
          </Link>
        </section>
      </div>
    );
  }

  const remainingMinutes = computeRemainingMinutes(
    order.estimatedMinutes,
    order.createdAt,
    nowMs
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {showReadyModal && (
        <ReadyModal code={order.code} onDismiss={handleDismissReady} />
      )}

      {/* Pickup code hero card */}
      <section className="rounded-2xl border border-line bg-card p-6 text-center shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Your pickup code
        </p>
        <div className="mt-3 inline-block rounded-2xl bg-soft px-8 py-4">
          <p className="font-heading text-5xl font-semibold tracking-wider text-primary sm:text-6xl">
            {order.code}
          </p>
        </div>
        <p className="mt-3 text-base font-medium text-ink">
          For <span className="font-semibold">{order.customerName}</span>
        </p>
      </section>

      {/* Progress stepper & live status message */}
      <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <OrderStepper status={order.status} />

        <div
          aria-live="polite"
          className={`mt-6 flex items-start gap-3 rounded-xl border p-4 ${
            order.status === 'ready'
              ? 'border-status-ok-text/20 bg-status-ok-bg text-status-ok-text'
              : order.status === 'collected'
                ? 'border-line bg-bg text-ink'
                : 'border-primary/15 bg-soft/60 text-ink'
          }`}
        >
          <span className="mt-0.5 shrink-0" aria-hidden="true">
            {order.status === 'ready' ? (
              <CheckCircle2 className="h-5 w-5 text-status-ok-text" />
            ) : order.status === 'collected' ? (
              <PackageCheck className="h-5 w-5 text-primary" />
            ) : (
              <Clock className="h-5 w-5 text-primary" />
            )}
          </span>
          <div className="text-sm leading-relaxed sm:text-base">
            {order.status === 'placed' && (
              <p className="font-medium">
                Payment confirmed. Your order is being prepared.
              </p>
            )}
            {order.status === 'preparing' && (
              <div>
                <p className="font-medium">The cafe is preparing your order.</p>
                <p className="mt-0.5 text-sm font-semibold text-primary">
                  About {remainingMinutes} min left
                </p>
              </div>
            )}
            {order.status === 'ready' && (
              <p className="font-semibold">
                Your order is ready. Show your code at the counter.
              </p>
            )}
            {order.status === 'collected' && (
              <p className="font-medium">Thanks! Enjoy your meal.</p>
            )}
          </div>
        </div>
      </section>

      {/* Order details card */}
      <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-semibold text-ink">
            Order details
          </h2>
          <div className="flex items-center gap-2">
            {order.paid && <StatusBadge kind="paid">Paid</StatusBadge>}
            <StatusBadge kind="info">
              {formatPaymentLabel(order.paymentMethod)}
            </StatusBadge>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-line">
          {order.items.map((item) => (
            <li
              key={`${item.id}-${item.name}`}
              className="flex items-center justify-between gap-3 py-3 text-sm sm:text-base"
            >
              <span className="text-ink">
                <span className="font-semibold text-primary">{item.qty}&times;</span>{' '}
                {item.name}
              </span>
              <span className="shrink-0 font-medium text-ink">
                {formatPKR(item.price * item.qty)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-2 flex items-center justify-between border-t border-line pt-4">
          <span className="text-sm font-medium text-muted">Total</span>
          <span className="font-heading text-xl font-semibold text-ink">
            {formatPKR(order.total)}
          </span>
        </div>
      </section>

      <div className="flex justify-center pt-1">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-card px-5 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Order more food</span>
        </Link>
      </div>
    </div>
  );
}
