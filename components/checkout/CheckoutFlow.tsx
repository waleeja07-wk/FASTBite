'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  CreditCard,
  Loader2,
  Phone,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  User,
  Wallet,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { useCart } from '@/context/CartContext';
import { db } from '@/lib/firebase';
import { formatPKR } from '@/lib/format';
import { generateOrderCode } from '@/lib/orderCode';
import { PaymentMethod } from '@/lib/types';
import { MockPaymentSheet } from './MockPaymentSheet';
import { OrderConfirmation } from './OrderConfirmation';

const LAST_ORDER_KEY = 'fastbite-last-order';

interface ConfirmedOrderState {
  id: string;
  code: string;
  estimatedMinutes: number;
  total: number;
  paymentMethod: PaymentMethod;
}

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  subtitle: string;
  Icon: typeof Smartphone;
}> = [
  {
    value: 'jazzcash',
    label: 'JazzCash',
    subtitle: 'Mobile wallet (demo)',
    Icon: Smartphone,
  },
  {
    value: 'easypaisa',
    label: 'Easypaisa',
    subtitle: 'Mobile wallet (demo)',
    Icon: Wallet,
  },
  {
    value: 'card',
    label: 'Card',
    subtitle: 'Debit / credit (demo)',
    Icon: CreditCard,
  },
];

function normalizePhone(raw: string): string {
  return raw.replace(/[\s-]/g, '').trim();
}

function validateName(raw: string): string | null {
  if (!raw.trim()) {
    return 'Please enter your name.';
  }
  return null;
}

function validatePhone(raw: string): string | null {
  const normalized = normalizePhone(raw);
  if (!normalized) {
    return 'Please enter your phone number.';
  }
  if (!/^03\d{9}$/.test(normalized)) {
    return 'Enter a valid Pakistani mobile number in 03XXXXXXXXX format (11 digits).';
  }
  return null;
}

export function CheckoutFlow() {
  const { items, total, estimatedMinutes, clear } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('jazzcash');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const [outOfStockItems, setOutOfStockItems] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] =
    useState<ConfirmedOrderState | null>(null);

  const submittingRef = useRef(false);

  const nameError =
    nameTouched || submitAttempted ? validateName(customerName) : null;
  const phoneError =
    phoneTouched || submitAttempted ? validatePhone(phone) : null;

  if (confirmedOrder) {
    return (
      <OrderConfirmation
        orderId={confirmedOrder.id}
        code={confirmedOrder.code}
        estimatedMinutes={confirmedOrder.estimatedMinutes}
        total={confirmedOrder.total}
        paymentMethod={confirmedOrder.paymentMethod}
      />
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <section className="rounded-3xl border border-line bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-soft text-primary">
            <ShoppingBag className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-ink">
            Your cart is empty
          </h1>
          <p className="mt-2 text-base text-muted">
            Add dishes from the cafe menu before checking out.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3 font-heading text-base font-semibold text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Back to menu</span>
          </Link>
        </section>
      </div>
    );
  }

  const handleOpenPaymentSheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing || submittingRef.current) return;

    setSubmitAttempted(true);
    setOutOfStockItems([]);
    setSubmitError(null);

    const nErr = validateName(customerName);
    const pErr = validatePhone(phone);
    if (nErr || pErr) {
      return;
    }

    setSheetKey((prev) => prev + 1);
    setSheetOpen(true);
  };

  const runStockCheckAndCreateOrder = async (withDemoDelay: boolean) => {
    if (submittingRef.current) return;

    const nErr = validateName(customerName);
    const pErr = validatePhone(phone);
    if (nErr || pErr) {
      setSubmitAttempted(true);
      setSheetOpen(false);
      return;
    }

    submittingRef.current = true;
    setIsProcessing(true);
    setSubmitError(null);
    setOutOfStockItems([]);

    try {
      if (withDemoDelay) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 2000);
        });
      }

      // Re-read menu_items documents for every item in the cart before saving
      const stockSnapshots = await Promise.all(
        items.map((item) => getDoc(doc(db, 'menu_items', item.id)))
      );

      const unavailable: string[] = [];
      stockSnapshots.forEach((snap, index) => {
        const cartItem = items[index];
        if (snap.exists() && snap.data()?.status === 'out_of_stock') {
          const liveName = snap.data()?.name;
          unavailable.push(
            typeof liveName === 'string' && liveName.trim()
              ? liveName
              : cartItem.name
          );
        }
      });

      if (unavailable.length > 0) {
        setOutOfStockItems(unavailable);
        setSheetOpen(false);
        return;
      }

      const code = generateOrderCode();
      const orderPayload = {
        code,
        customerName: customerName.trim(),
        phone: normalizePhone(phone),
        items: items.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          qty: item.qty,
        })),
        total,
        estimatedMinutes,
        status: 'placed' as const,
        paid: true,
        paymentMethod,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'orders'), orderPayload);

      try {
        window.localStorage.setItem(LAST_ORDER_KEY, docRef.id);
        window.dispatchEvent(new Event('storage'));
      } catch {
        // Ignore storage access errors
      }

      setConfirmedOrder({
        id: docRef.id,
        code,
        estimatedMinutes,
        total,
        paymentMethod,
      });
      setSheetOpen(false);
      clear();
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : 'Unable to reach Firestore.';
      setSheetOpen(false);
      setSubmitError(
        `We couldn't place your order (${detail}). Your cart is still saved.`
      );
    } finally {
      setIsProcessing(false);
      submittingRef.current = false;
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Page heading */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to menu</span>
          </Link>
          <h1 className="mt-1 font-heading text-2xl font-bold text-ink sm:text-3xl">
            Checkout
          </h1>
        </div>
        <StatusBadge kind="info" className="px-3 py-1 text-sm font-semibold">
          Demo payment
        </StatusBadge>
      </header>

      {/* Out-of-stock block alert */}
      {outOfStockItems.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-status-out-text/25 bg-status-out-bg p-5 text-status-out-text shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="font-heading text-lg font-semibold">
                {outOfStockItems.length === 1
                  ? `${outOfStockItems[0]} is out of stock`
                  : 'Some items in your cart are out of stock'}
              </h2>
              <p className="mt-1 text-sm">
                Unavailable right now: {outOfStockItems.join(', ')}. Please
                return to the menu to update your cart before placing the order.
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-status-out-text px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to menu</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Firestore write error alert with Try again */}
      {submitError && (
        <div
          role="alert"
          className="rounded-2xl border border-status-out-text/25 bg-status-out-bg p-5 text-status-out-text shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="font-heading text-lg font-semibold">
                Order could not be saved
              </h2>
              <p className="mt-1 text-sm">{submitError}</p>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void runStockCheckAndCreateOrder(false)}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-status-out-text px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Retrying...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Try again</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order summary */}
      <section
        aria-labelledby="order-summary-heading"
        className="rounded-3xl border border-line bg-card p-5 shadow-sm sm:p-6"
      >
        <h2
          id="order-summary-heading"
          className="font-heading text-xl font-semibold text-ink"
        >
          Order summary
        </h2>

        <ul className="mt-4 divide-y divide-line">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-3 text-base"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl" aria-hidden="true">
                  {item.emoji}
                </span>
                <div>
                  <p className="font-semibold text-ink">{item.name}</p>
                  <p className="text-sm text-muted">
                    Qty {item.qty} × {formatPKR(item.price)}
                  </p>
                </div>
              </div>
              <span className="font-heading font-semibold text-ink">
                {formatPKR(item.price * item.qty)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <span className="text-base font-semibold text-muted">Total</span>
          <span className="font-heading text-2xl font-bold text-primary">
            {formatPKR(total)}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-soft/50 px-4 py-3 text-sm font-medium text-primaryDark">
          <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Estimated preparation time: about {estimatedMinutes} min
          </span>
        </div>
      </section>

      {/* Customer details + Payment method form */}
      <form onSubmit={handleOpenPaymentSheet} noValidate className="space-y-6">
        {/* Customer details */}
        <section
          aria-labelledby="customer-details-heading"
          className="rounded-3xl border border-line bg-card p-5 shadow-sm sm:p-6"
        >
          <h2
            id="customer-details-heading"
            className="font-heading text-xl font-semibold text-ink"
          >
            Customer details
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="customer-name"
                className="flex items-center gap-2 text-sm font-semibold text-ink"
              >
                <User className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Full name</span>
              </label>
              <input
                id="customer-name"
                type="text"
                autoComplete="name"
                required
                placeholder="e.g. Ayesha Khan"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                onBlur={() => setNameTouched(true)}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'customer-name-error' : undefined}
                className={`mt-2 min-h-[48px] w-full rounded-xl border bg-bg px-4 py-2.5 text-base text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 ${
                  nameError
                    ? 'border-status-out-text focus:border-status-out-text focus:ring-status-out-text/20'
                    : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
              />
              {nameError && (
                <p
                  id="customer-name-error"
                  role="alert"
                  className="mt-1.5 text-sm font-medium text-status-out-text"
                >
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="flex items-center gap-2 text-sm font-semibold text-ink"
              >
                <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Mobile number</span>
              </label>
              <input
                id="customer-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                placeholder="03001234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setPhoneTouched(true)}
                aria-invalid={Boolean(phoneError)}
                aria-describedby={
                  phoneError ? 'customer-phone-error' : 'customer-phone-hint'
                }
                className={`mt-2 min-h-[48px] w-full rounded-xl border bg-bg px-4 py-2.5 text-base text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 ${
                  phoneError
                    ? 'border-status-out-text focus:border-status-out-text focus:ring-status-out-text/20'
                    : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
              />
              {phoneError ? (
                <p
                  id="customer-phone-error"
                  role="alert"
                  className="mt-1.5 text-sm font-medium text-status-out-text"
                >
                  {phoneError}
                </p>
              ) : (
                <p id="customer-phone-hint" className="mt-1.5 text-xs text-muted">
                  Pakistani mobile format: 03XXXXXXXXX
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Payment method */}
        <section
          aria-labelledby="payment-method-heading"
          className="rounded-3xl border border-line bg-card p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="payment-method-heading"
              className="font-heading text-xl font-semibold text-ink"
            >
              Payment method
            </h2>
            <StatusBadge kind="info">Demo only</StatusBadge>
          </div>

          <p className="mt-2 rounded-xl bg-soft/50 px-3.5 py-2.5 text-sm font-medium text-primaryDark">
            Demo payment. No real money is charged.
          </p>

          <div
            role="radiogroup"
            aria-label="Select demo payment method"
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {PAYMENT_OPTIONS.map(({ value, label, subtitle, Icon }) => {
              const selected = paymentMethod === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setPaymentMethod(value)}
                  className={`flex min-h-[72px] items-center gap-3 rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                    selected
                      ? 'border-primary bg-soft/60 ring-2 ring-primary/25'
                      : 'border-line bg-bg/60 hover:bg-soft/30'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-primary text-onPrimary'
                        : 'bg-card text-primary border border-line'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-heading text-base font-semibold text-ink">
                      {label}
                    </p>
                    <p className="text-xs text-muted">{subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pay CTA */}
        <div className="space-y-2">
          <button
            type="submit"
            disabled={isProcessing}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-4 font-heading text-lg font-semibold text-onPrimary shadow-sm transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Processing demo payment...</span>
              </>
            ) : (
              <span>Pay {formatPKR(total)}</span>
            )}
          </button>
          <p className="text-center text-xs text-muted">
            Demo checkout — no real payment gateway or charge occurs.
          </p>
        </div>
      </form>

      {/* Mock payment sheet */}
      {sheetOpen && (
        <MockPaymentSheet
          key={`${sheetKey}-${paymentMethod}`}
          paymentMethod={paymentMethod}
          total={total}
          initialPhone={phone}
          isProcessing={isProcessing}
          onClose={() => {
            if (!isProcessing) setSheetOpen(false);
          }}
          onConfirm={() => void runStockCheckAndCreateOrder(true)}
        />
      )}
    </div>
  );
}
