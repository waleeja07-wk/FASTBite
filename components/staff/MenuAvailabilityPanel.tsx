'use client';

import Link from 'next/link';
import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { Check, Clock, Loader2, Minus, Plus, UtensilsCrossed } from 'lucide-react';
import { db } from '@/lib/firebase';
import { formatPKR } from '@/lib/format';
import { MenuItem, MenuStatus } from '@/lib/types';

interface MenuAvailabilityPanelProps {
  items: MenuItem[];
  loading: boolean;
  error: string | null;
  onError: (message: string) => void;
}

const STATUS_OPTIONS: Array<{
  value: MenuStatus;
  label: string;
  activeClass: string;
}> = [
  {
    value: 'ready_now',
    label: 'Ready now',
    activeClass:
      'bg-status-ok-bg text-status-ok-text border-status-ok-text/25 shadow-xs font-semibold',
  },
  {
    value: 'made_to_order',
    label: 'Made to order',
    activeClass:
      'bg-status-wait-bg text-status-wait-text border-status-wait-text/25 shadow-xs font-semibold',
  },
  {
    value: 'out_of_stock',
    label: 'Out of stock',
    activeClass:
      'bg-status-out-bg text-status-out-text border-status-out-text/25 shadow-xs font-semibold',
  },
];

function MenuAvailabilityRow({
  item,
  onError,
}: {
  item: MenuItem;
  onError: (message: string) => void;
}) {
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingPrep, setUpdatingPrep] = useState(false);
  const [prepDraft, setPrepDraft] = useState<string | null>(null);

  const displayedPrep = prepDraft ?? String(item.prepTimeMin);

  const handleStatusChange = async (nextStatus: MenuStatus) => {
    if (nextStatus === item.status || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await updateDoc(doc(db, 'menu_items', item.id), { status: nextStatus });
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : 'Please check your connection.';
      onError(`Failed to update ${item.name} availability: ${detail}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const commitPrepTime = async (rawValue: string) => {
    const parsed = Math.round(Number(rawValue));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 120) {
      setPrepDraft(null);
      onError(`Prep time for ${item.name} must be between 1 and 120 minutes.`);
      return;
    }

    if (parsed === item.prepTimeMin) {
      setPrepDraft(null);
      return;
    }

    setUpdatingPrep(true);
    try {
      await updateDoc(doc(db, 'menu_items', item.id), { prepTimeMin: parsed });
      setPrepDraft(null);
    } catch (err) {
      setPrepDraft(null);
      const detail =
        err instanceof Error ? err.message : 'Please check your connection.';
      onError(`Failed to update ${item.name} prep time: ${detail}`);
    } finally {
      setUpdatingPrep(false);
    }
  };

  const adjustPrepTime = (delta: number) => {
    const current = Math.round(Number(displayedPrep)) || item.prepTimeMin;
    const clamped = Math.min(120, Math.max(1, current + delta));
    setPrepDraft(String(clamped));
    void commitPrepTime(String(clamped));
  };

  const parsedDraft = prepDraft !== null ? Math.round(Number(prepDraft)) : null;
  const prepDirty =
    parsedDraft !== null &&
    Number.isFinite(parsedDraft) &&
    parsedDraft !== item.prepTimeMin;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-bg/60 p-4 xl:flex-row xl:items-center xl:justify-between">
      {/* Item info */}
      <div className="flex items-center justify-between gap-4 xl:min-w-[230px]">
        <div className="flex items-center gap-3">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-card text-2xl shadow-xs border border-line"
            aria-hidden="true"
          >
            {item.emoji}
          </span>
          <div>
            <p className="font-heading text-lg font-semibold text-ink">
              {item.name}
            </p>
            <p className="text-sm font-medium text-muted">
              {formatPKR(item.price)}
            </p>
          </div>
        </div>
      </div>

      {/* Controls: Prep time + Segmented status */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
        {/* Editable prep time (minutes) */}
        <div className="flex items-center gap-1.5 rounded-xl border border-line bg-card px-2.5 py-1.5">
          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Prep
          </span>
          <button
            type="button"
            aria-label={`Decrease ${item.name} prep time`}
            disabled={updatingPrep || item.prepTimeMin <= 1}
            onClick={() => adjustPrepTime(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink transition-colors hover:bg-soft disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input
            type="number"
            min={1}
            max={120}
            aria-label={`${item.name} prep time in minutes`}
            value={displayedPrep}
            disabled={updatingPrep}
            onChange={(e) => setPrepDraft(e.target.value)}
            onBlur={() => void commitPrepTime(displayedPrep)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              }
            }}
            className="w-12 rounded-lg border border-line bg-bg py-1 text-center text-sm font-semibold text-ink focus:border-primary focus:outline-none"
          />
          <span className="text-xs font-medium text-muted">min</span>
          <button
            type="button"
            aria-label={`Increase ${item.name} prep time`}
            disabled={updatingPrep || item.prepTimeMin >= 120}
            onClick={() => adjustPrepTime(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink transition-colors hover:bg-soft disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          {prepDirty && !updatingPrep && (
            <button
              type="button"
              aria-label={`Save ${item.name} prep time`}
              onClick={() => void commitPrepTime(displayedPrep)}
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-onPrimary hover:bg-primaryDark"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
          {updatingPrep && (
            <Loader2
              className="ml-1 h-4 w-4 animate-spin text-primary"
              aria-label="Saving prep time"
            />
          )}
        </div>

        {/* Three-option segmented control */}
        <div
          role="group"
          aria-label={`${item.name} availability`}
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-card p-1.5"
        >
          {STATUS_OPTIONS.map((option) => {
            const isSelected = item.status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                disabled={updatingStatus}
                onClick={() => void handleStatusChange(option.value)}
                className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-70 ${
                  isSelected
                    ? option.activeClass
                    : 'border-transparent text-muted hover:bg-bg hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MenuAvailabilityPanel({
  items,
  loading,
  error,
  onError,
}: MenuAvailabilityPanelProps) {
  return (
    <section
      id="menu-availability"
      aria-labelledby="menu-availability-heading"
      className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-primary">
            <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="menu-availability-heading"
              className="font-heading text-xl font-semibold text-ink sm:text-2xl"
            >
              Menu availability
            </h2>
            <p className="text-sm text-muted">
              Changes sync live to the student menu at the counter and online.
            </p>
          </div>
        </div>

        <span className="rounded-full bg-soft px-3 py-1 text-sm font-semibold text-primary">
          {items.length} items
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl bg-status-out-bg px-4 py-3 text-sm font-medium text-status-out-text"
        >
          Could not load menu items: {error}
        </div>
      )}

      {loading ? (
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-2xl border border-line bg-bg"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-line bg-bg/60 p-6 text-center">
          <p className="text-base font-medium text-ink">
            No menu items found in Firestore yet.
          </p>
          <p className="mt-1 text-sm text-muted">
            Seed the 7 FASTBite menu items first to manage live availability.
          </p>
          <Link
            href="/seed"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-onPrimary transition-colors hover:bg-primaryDark"
          >
            Go to /seed
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {items.map((item) => (
            <MenuAvailabilityRow key={item.id} item={item} onError={onError} />
          ))}
        </div>
      )}
    </section>
  );
}
