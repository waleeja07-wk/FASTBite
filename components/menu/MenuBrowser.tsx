'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot, writeBatch } from 'firebase/firestore';
import { AlertCircle, RotateCcw, UtensilsCrossed } from 'lucide-react';
import { CartBar } from '@/components/cart/CartBar';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { useCart } from '@/context/CartContext';
import { db } from '@/lib/firebase';
import { seedMenuItems } from '@/lib/seedData';
import { MenuItem, MenuStatus } from '@/lib/types';
import { MenuCard } from './MenuCard';
import { MenuSkeleton } from './MenuSkeleton';

type CategoryFilter = 'all' | 'meals' | 'snacks' | 'fast_food';

const CATEGORY_CHIPS: Array<{ value: CategoryFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'meals', label: 'Meals' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'fast_food', label: 'Fast food' },
];

const VALID_STATUSES: ReadonlySet<MenuStatus> = new Set([
  'ready_now',
  'made_to_order',
  'out_of_stock',
]);

function normalizeMenuItem(id: string, data: Record<string, unknown>): MenuItem {
  const rawStatus = data.status;
  const status: MenuStatus =
    typeof rawStatus === 'string' && VALID_STATUSES.has(rawStatus as MenuStatus)
      ? (rawStatus as MenuStatus)
      : 'made_to_order';

  return {
    id,
    name:
      typeof data.name === 'string' && data.name.trim().length > 0
        ? data.name.trim()
        : id,
    price:
      typeof data.price === 'number' && Number.isFinite(data.price)
        ? data.price
        : 0,
    category:
      typeof data.category === 'string' && data.category.trim().length > 0
        ? data.category.trim()
        : 'meals',
    image: typeof data.image === 'string' ? data.image : '',
    emoji:
      typeof data.emoji === 'string' && data.emoji.trim().length > 0
        ? data.emoji
        : '🍽️',
    status,
    prepTimeMin:
      typeof data.prepTimeMin === 'number' && Number.isFinite(data.prepTimeMin)
        ? data.prepTimeMin
        : 10,
  };
}

export function MenuBrowser() {
  const { count } = useCart();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hasAttemptedAutoSeedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let isFirstSnapshot = true;

    const unsubscribe = onSnapshot(
      collection(db, 'menu_items'),
      (snapshot) => {
        if (!active) return;

        const wasFirstSnapshot = isFirstSnapshot;
        isFirstSnapshot = false;

        if (
          wasFirstSnapshot &&
          snapshot.empty &&
          !hasAttemptedAutoSeedRef.current
        ) {
          hasAttemptedAutoSeedRef.current = true;
          const batch = writeBatch(db);
          for (const item of seedMenuItems) {
            batch.set(doc(db, 'menu_items', item.id), item);
          }
          void batch.commit().catch((seedErr: unknown) => {
            if (!active) return;
            const message =
              seedErr instanceof Error
                ? seedErr.message
                : 'Unable to initialize the cafe menu right now.';
            setError(message);
            setLoading(false);
          });
          return;
        }

        const items = snapshot.docs
          .map((docSnap) =>
            normalizeMenuItem(docSnap.id, docSnap.data() as Record<string, unknown>)
          )
          .sort((a, b) => a.name.localeCompare(b.name));

        setMenuItems(items);
        setError(null);
        setLoading(false);
      },
      (err) => {
        if (!active) return;
        setError(err.message || 'Unable to load the cafe menu right now.');
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [retryKey]);

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    setRetryKey((prev) => prev + 1);
  };

  const liveMenuById = useMemo(
    () => new Map(menuItems.map((item) => [item.id, item])),
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return menuItems;
    return menuItems.filter((item) => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  return (
    <section
      aria-label="Cafe menu"
      className={count > 0 ? 'space-y-5 pb-24' : 'space-y-5'}
    >
      {/* Category filter chips */}
      <div
        role="group"
        aria-label="Filter menu by category"
        className="flex flex-wrap items-center gap-2"
      >
        {CATEGORY_CHIPS.map((chip) => {
          const active = selectedCategory === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(chip.value)}
              className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                active
                  ? 'border-primary bg-primary text-onPrimary'
                  : 'border-line bg-card text-ink hover:bg-soft'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Loading skeleton */}
      {loading && <MenuSkeleton />}

      {/* Firestore error state */}
      {!loading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-status-out-text/20 bg-status-out-bg p-6 text-center text-status-out-text"
        >
          <AlertCircle className="mx-auto h-8 w-8" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-semibold">
            Could not load the menu
          </h2>
          <p className="mt-1 text-sm">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-status-out-text px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      )}

      {/* Empty menu state */}
      {!loading && !error && menuItems.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-primary">
            <UtensilsCrossed className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-semibold text-ink">
            No menu items yet
          </h2>
          <p className="mt-1 text-sm text-muted">
            The cafe menu hasn&apos;t been populated in Firestore yet. Check back
            soon!
          </p>
        </div>
      )}

      {/* Empty category filter state */}
      {!loading && !error && menuItems.length > 0 && filteredItems.length === 0 && (
        <div className="rounded-2xl border border-line bg-card p-8 text-center">
          <p className="font-heading text-base font-semibold text-ink">
            No items in this category right now.
          </p>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-onPrimary transition-colors hover:bg-primaryDark"
          >
            Show all items
          </button>
        </div>
      )}

      {/* Menu grid: 2 cols phones, 3 cols tablets, 4 cols desktop */}
      {!loading && !error && filteredItems.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filteredItems.map((item) => (
            <MenuCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Floating cart bar & bottom sheet drawer */}
      <CartBar onOpenDrawer={() => setDrawerOpen(true)} />
      <CartDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        liveMenuById={liveMenuById}
      />
    </section>
  );
}
