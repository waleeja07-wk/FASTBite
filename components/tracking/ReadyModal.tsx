'use client';

import { useEffect } from 'react';
import { BellRing } from 'lucide-react';

interface ReadyModalProps {
  code: string;
  onDismiss: () => void;
}

export function ReadyModal({ code, onDismiss }: ReadyModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ready-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-soft text-primary">
          <BellRing className="h-10 w-10" aria-hidden="true" />
        </div>

        <h2
          id="ready-modal-title"
          className="mt-5 font-heading text-2xl font-semibold text-ink sm:text-3xl"
        >
          Your order is ready!
        </h2>

        <p className="mt-3 text-base text-muted">
          Show code{' '}
          <span className="inline-block rounded-lg bg-soft px-2.5 py-0.5 font-heading text-lg font-semibold text-primary">
            {code}
          </span>{' '}
          at the counter and collect your food.
        </p>

        <button
          type="button"
          onClick={onDismiss}
          autoFocus
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-primary px-6 py-3 text-base font-medium text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
