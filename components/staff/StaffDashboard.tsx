'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChefHat,
  Inbox,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { MenuItem, Order } from '@/lib/types';
import { MenuAvailabilityPanel } from './MenuAvailabilityPanel';
import { OrderCard } from './OrderCard';
import { playNewOrderBeep, unlockSound } from './sound';
import {
  normalizeMenuItem,
  normalizeOrder,
  sortMenuItemsCanonical,
  sortOrdersOldestFirst,
} from './utils';

interface ToastMessage {
  id: number;
  text: string;
}

const HIGHLIGHT_DURATION_MS = 6000;
const RELATIVE_TIME_TICK_MS = 30_000;

export function StaffDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [collectedOpen, setCollectedOpen] = useState(false);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(
    () => new Set()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const soundEnabledRef = useRef(false);
  const hasInitialOrdersRef = useRef(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const highlightTimersRef = useRef<Map<string, number>>(new Map());
  const toastCounterRef = useRef(0);

  const pushErrorToast = useCallback((text: string) => {
    const id = ++toastCounterRef.current;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const triggerHighlight = useCallback((orderId: string) => {
    setHighlightedIds((prev) => {
      const next = new Set(prev);
      next.add(orderId);
      return next;
    });

    const existingTimer = highlightTimersRef.current.get(orderId);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
    }

    const timer = window.setTimeout(() => {
      highlightTimersRef.current.delete(orderId);
      setHighlightedIds((prev) => {
        if (!prev.has(orderId)) return prev;
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }, HIGHLIGHT_DURATION_MS);

    highlightTimersRef.current.set(orderId, timer);
  }, []);

  // Update relative "X min ago" timestamps every 30 seconds on the client
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, RELATIVE_TIME_TICK_MS);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  // Cleanup highlight timers on unmount
  useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  // Real-time orders subscription (ordered by createdAt descending)
  useEffect(() => {
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const nextOrders = snapshot.docs.map((docSnap) =>
          normalizeOrder(docSnap.id, docSnap.data() as Record<string, unknown>)
        );

        if (!hasInitialOrdersRef.current) {
          hasInitialOrdersRef.current = true;
          knownOrderIdsRef.current = new Set(nextOrders.map((o) => o.id));
        } else {
          let shouldBeep = false;
          for (const change of snapshot.docChanges()) {
            const docId = change.doc.id;
            if (
              change.type === 'added' &&
              !knownOrderIdsRef.current.has(docId)
            ) {
              const incoming = nextOrders.find((o) => o.id === docId);
              if (incoming && incoming.status === 'placed') {
                triggerHighlight(docId);
                shouldBeep = true;
              }
            }
          }

          for (const order of nextOrders) {
            knownOrderIdsRef.current.add(order.id);
          }

          if (shouldBeep && soundEnabledRef.current) {
            playNewOrderBeep();
          }
        }

        setOrders(nextOrders);
        setOrdersError(null);
        setOrdersLoading(false);
      },
      (err) => {
        setOrdersError(err.message);
        setOrdersLoading(false);
        pushErrorToast(`Orders stream error: ${err.message}`);
      }
    );

    return () => unsubscribe();
  }, [pushErrorToast, triggerHighlight]);

  // Real-time menu_items subscription
  useEffect(() => {
    const menuRef = collection(db, 'menu_items');
    const unsubscribe = onSnapshot(
      menuRef,
      (snapshot) => {
        const mapped = snapshot.docs.map((docSnap) =>
          normalizeMenuItem(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        setMenuItems(sortMenuItemsCanonical(mapped));
        setMenuError(null);
        setMenuLoading(false);
      },
      (err) => {
        setMenuError(err.message);
        setMenuLoading(false);
        pushErrorToast(`Menu stream error: ${err.message}`);
      }
    );

    return () => unsubscribe();
  }, [pushErrorToast]);

  const handleToggleSound = async () => {
    if (soundEnabled) {
      soundEnabledRef.current = false;
      setSoundEnabled(false);
      return;
    }

    const unlocked = await unlockSound();
    soundEnabledRef.current = true;
    setSoundEnabled(true);
    if (unlocked) {
      playNewOrderBeep();
    }
  };

  // Bucket orders and sort active columns oldest-first
  const { placedOrders, preparingOrders, readyOrders, collectedOrders } =
    useMemo(() => {
      const placed: Order[] = [];
      const preparing: Order[] = [];
      const ready: Order[] = [];
      const collected: Order[] = [];

      for (const order of orders) {
        if (order.status === 'placed') placed.push(order);
        else if (order.status === 'preparing') preparing.push(order);
        else if (order.status === 'ready') ready.push(order);
        else collected.push(order);
      }

      return {
        placedOrders: sortOrdersOldestFirst(placed),
        preparingOrders: sortOrdersOldestFirst(preparing),
        readyOrders: sortOrdersOldestFirst(ready),
        collectedOrders: collected,
      };
    }, [orders]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Cafe Staff Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-status-ok-bg px-3 py-1 text-xs font-semibold text-status-ok-text">
              <span
                className="h-2 w-2 rounded-full bg-status-ok-text animate-pulse"
                aria-hidden="true"
              />
              Live sync
            </span>
          </div>
          <p className="mt-1 text-sm text-muted sm:text-base">
            FAST NUCES Peshawar counter queue — oldest orders appear at the top.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="#menu-availability"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-bg px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-soft"
          >
            <Utensils className="h-4 w-4 text-primary" aria-hidden="true" />
            Menu stock ({menuItems.length})
          </a>

          <button
            type="button"
            aria-pressed={soundEnabled}
            onClick={() => void handleToggleSound()}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
              soundEnabled
                ? 'border-primary bg-primary text-onPrimary hover:bg-primaryDark'
                : 'border-line bg-card text-ink hover:bg-soft'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Sound enabled</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-muted" aria-hidden="true" />
                <span>Enable sound</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Orders stream error banner if Firestore fails to connect */}
      {ordersError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-status-out-text/20 bg-status-out-bg p-4 text-sm font-medium text-status-out-text"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Unable to subscribe to live orders</p>
            <p className="mt-0.5">{ordersError}</p>
          </div>
        </div>
      )}

      {/* Top stats row */}
      <section
        aria-label="Order queue summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5 shadow-sm">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted">
              New
            </p>
            <p className="mt-1 font-heading text-4xl font-bold text-primary">
              {placedOrders.length}
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-primary">
            <Bell className="h-6 w-6" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5 shadow-sm">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted">
              Preparing
            </p>
            <p className="mt-1 font-heading text-4xl font-bold text-status-wait-text">
              {preparingOrders.length}
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-status-wait-bg text-status-wait-text">
            <ChefHat className="h-6 w-6" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-line bg-card p-5 shadow-sm">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted">
              Ready for pickup
            </p>
            <p className="mt-1 font-heading text-4xl font-bold text-status-ok-text">
              {readyOrders.length}
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-status-ok-bg text-status-ok-text">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
        </div>
      </section>

      {/* Three active order columns */}
      <section
        aria-label="Active orders board"
        className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      >
        {/* Column 1: New orders */}
        <div className="flex flex-col rounded-2xl border border-line bg-card/70 p-4">
          <div className="mb-4 flex items-center justify-between gap-2 px-1">
            <h2 className="font-heading text-xl font-bold text-ink">
              New orders
            </h2>
            <span className="rounded-full bg-soft px-3 py-1 text-sm font-bold text-primary">
              {placedOrders.length}
            </span>
          </div>

          {ordersLoading ? (
            <ColumnSkeleton />
          ) : placedOrders.length === 0 ? (
            <EmptyColumnCard message="No orders yet. New orders appear here instantly." />
          ) : (
            <div className="space-y-4">
              {placedOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  isHighlighted={highlightedIds.has(order.id)}
                  onError={pushErrorToast}
                />
              ))}
            </div>
          )}
        </div>

        {/* Column 2: Preparing */}
        <div className="flex flex-col rounded-2xl border border-line bg-card/70 p-4">
          <div className="mb-4 flex items-center justify-between gap-2 px-1">
            <h2 className="font-heading text-xl font-bold text-ink">
              Preparing
            </h2>
            <span className="rounded-full bg-status-wait-bg px-3 py-1 text-sm font-bold text-status-wait-text">
              {preparingOrders.length}
            </span>
          </div>

          {ordersLoading ? (
            <ColumnSkeleton />
          ) : preparingOrders.length === 0 ? (
            <EmptyColumnCard message="No orders preparing right now." />
          ) : (
            <div className="space-y-4">
              {preparingOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  onError={pushErrorToast}
                />
              ))}
            </div>
          )}
        </div>

        {/* Column 3: Ready for pickup */}
        <div className="flex flex-col rounded-2xl border border-line bg-card/70 p-4">
          <div className="mb-4 flex items-center justify-between gap-2 px-1">
            <h2 className="font-heading text-xl font-bold text-ink">
              Ready for pickup
            </h2>
            <span className="rounded-full bg-status-ok-bg px-3 py-1 text-sm font-bold text-status-ok-text">
              {readyOrders.length}
            </span>
          </div>

          {ordersLoading ? (
            <ColumnSkeleton />
          ) : readyOrders.length === 0 ? (
            <EmptyColumnCard message="No orders ready for pickup." />
          ) : (
            <div className="space-y-4">
              {readyOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  nowMs={nowMs}
                  onError={pushErrorToast}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Collapsed "Collected today" section */}
      <section
        aria-label="Collected today"
        className="rounded-2xl border border-line bg-card shadow-sm"
      >
        <button
          type="button"
          aria-expanded={collectedOpen}
          onClick={() => setCollectedOpen((prev) => !prev)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left transition-colors hover:bg-bg/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-6"
        >
          <div className="flex items-center gap-3">
            {collectedOpen ? (
              <ChevronDown className="h-5 w-5 text-primary" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-5 w-5 text-primary" aria-hidden="true" />
            )}
            <h2 className="font-heading text-xl font-semibold text-ink">
              Collected today
            </h2>
          </div>

          <span className="rounded-full bg-status-neutral-bg px-3 py-1 text-sm font-semibold text-status-neutral-text">
            {collectedOrders.length}
          </span>
        </button>

        {collectedOpen && (
          <div className="border-t border-line p-5 sm:p-6">
            {collectedOrders.length === 0 ? (
              <p className="text-base text-muted">
                No collected orders yet today.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {collectedOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    nowMs={nowMs}
                    onError={pushErrorToast}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Menu availability panel */}
      <MenuAvailabilityPanel
        items={menuItems}
        loading={menuLoading}
        error={menuError}
        onError={pushErrorToast}
      />

      {/* Error toast stack */}
      {toasts.length > 0 && (
        <div
          aria-live="assertive"
          className="fixed bottom-24 right-4 z-50 flex max-w-md flex-col gap-2 md:bottom-6"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-status-out-text/25 bg-status-out-bg px-4 py-3 text-sm font-semibold text-status-out-text shadow-lg"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <span className="flex-1">{toast.text}</span>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-1 hover:bg-status-out-text/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyColumnCard({ message }: { message: string }) {
  return (
    <div className="flex min-h-[160px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-bg/60 p-6 text-center">
      <Inbox className="mb-2 h-8 w-8 text-muted/70" aria-hidden="true" />
      <p className="text-base font-medium text-muted">{message}</p>
    </div>
  );
}

function ColumnSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2].map((n) => (
        <div
          key={n}
          className="h-56 animate-pulse rounded-2xl border border-line bg-card"
        />
      ))}
    </div>
  );
}
