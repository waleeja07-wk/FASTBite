'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { formatPKR } from '@/lib/format';
import { PaymentMethod } from '@/lib/types';

interface OrderConfirmationProps {
  orderId: string;
  code: string;
  estimatedMinutes: number;
  total: number;
  paymentMethod: PaymentMethod;
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  jazzcash: 'JazzCash (demo)',
  easypaisa: 'Easypaisa (demo)',
  card: 'Card (demo)',
};

export function OrderConfirmation({
  orderId,
  code,
  estimatedMinutes,
  total,
  paymentMethod,
}: OrderConfirmationProps) {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState(4);

  useEffect(() => {
    const countdown = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    const redirectTimer = window.setTimeout(() => {
      router.push(`/order/${orderId}`);
    }, 4000);

    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(redirectTimer);
    };
  }, [orderId, router]);

  return (
    <div className="mx-auto max-w-xl">
      <section className="rounded-3xl border border-line bg-card p-6 text-center shadow-sm sm:p-8">
        {/* Large green check */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-status-ok-bg text-status-ok-text">
          <CheckCircle2 className="h-12 w-12" aria-hidden="true" />
        </div>

        <div className="mt-4 flex justify-center">
          <StatusBadge kind="paid" className="px-3 py-1 text-sm font-semibold">
            Demo payment complete
          </StatusBadge>
        </div>

        <h1 className="mt-4 font-heading text-3xl font-bold text-ink">
          Payment confirmed
        </h1>
        <p className="mt-2 text-lg font-medium text-muted">
          Your order is being prepared
        </p>

        {/* Very large pickup code */}
        <div className="mt-6 rounded-2xl border border-primary/20 bg-soft/45 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-primaryDark">
            Pickup code
          </p>
          <p className="mt-1 font-heading text-5xl font-bold tracking-wider text-primary sm:text-6xl">
            {code}
          </p>
        </div>

        {/* Estimated time & summary */}
        <div className="mt-5 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-bg p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Estimated time</span>
            </div>
            <p className="mt-1 font-heading text-lg font-semibold text-ink">
              About {estimatedMinutes} min
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-bg p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Paid ({METHOD_LABELS[paymentMethod]})
            </p>
            <p className="mt-1 font-heading text-lg font-semibold text-ink">
              {formatPKR(total)}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted">
          Demo payment only — no real money was charged.
        </p>

        {/* Track my order button */}
        <Link
          href={`/order/${orderId}`}
          className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 font-heading text-lg font-semibold text-onPrimary shadow-sm transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span>Track my order</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>

        <p className="mt-3 text-sm text-muted">
          Redirecting automatically in {secondsLeft}s...
        </p>
      </section>
    </div>
  );
}
