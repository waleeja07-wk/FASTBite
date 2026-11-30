'use client';

import { Check } from 'lucide-react';
import type { OrderStatus } from '@/lib/types';

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Placed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'collected', label: 'Collected' },
];

export function OrderStepper({ status }: { status: OrderStatus }) {
  const currentIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.key === status)
  );

  return (
    <nav aria-label="Order progress">
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <li key={step.key} className="relative flex flex-col items-center text-center">
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-4.5 h-0.5 w-full -translate-y-1/2 ${
                    index < currentIndex ? 'bg-primary' : 'bg-line'
                  }`}
                />
              )}

              <span
                aria-current={isCurrent ? 'step' : undefined}
                className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
                  isCompleted
                    ? 'border-primary bg-primary text-onPrimary'
                    : isCurrent
                      ? 'border-primary bg-primary text-onPrimary ring-4 ring-soft'
                      : 'border-line bg-card text-muted'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>

              <span
                className={`mt-2 text-xs font-medium sm:text-sm ${
                  isCurrent
                    ? 'font-semibold text-primary'
                    : isCompleted
                      ? 'text-ink'
                      : 'text-muted'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
