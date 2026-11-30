'use client';

import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { seedMenuItems } from '@/lib/seedData';
import { StatusBadge } from '@/components/StatusBadge';

export default function SeedPage() {
  const [loading, setLoading] = useState(false);
  const [seededCount, setSeededCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSeed = async () => {
    setLoading(true);
    setError(null);
    setSeededCount(null);

    try {
      await Promise.all(
        seedMenuItems.map((item) =>
          setDoc(doc(db, 'menu_items', item.id), item)
        )
      );
      setSeededCount(seedMenuItems.length);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to seed menu items.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <section className="rounded-2xl border border-line bg-card p-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-semibold text-ink">
            Seed sample menu
          </h1>
          <StatusBadge kind="info">{seedMenuItems.length} items</StatusBadge>
        </div>

        <p className="mt-2 text-sm text-muted">
          Write the {seedMenuItems.length} FASTBite sample dishes to the Firestore{' '}
          <code className="rounded bg-soft px-1.5 py-0.5 text-xs text-ink">
            menu_items
          </code>{' '}
          collection. Safe to run multiple times.
        </p>

        <button
          type="button"
          onClick={handleSeed}
          disabled={loading}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-onPrimary transition-colors hover:bg-primaryDark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Loading sample menu...' : 'Load sample menu'}
        </button>

        {seededCount !== null && (
          <div className="mt-4 rounded-xl bg-status-ok-bg px-4 py-3 text-sm font-medium text-status-ok-text">
            Loaded {seededCount} menu items into Firestore collection{' '}
            <code>menu_items</code>.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-status-out-bg px-4 py-3 text-sm font-medium text-status-out-text">
            Error: {error}
          </div>
        )}
      </section>
    </div>
  );
}
