'use client';

import { useState } from 'react';
import {
  CreditCard,
  Loader2,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { formatPKR } from '@/lib/format';
import { PaymentMethod } from '@/lib/types';

interface MockPaymentSheetProps {
  paymentMethod: PaymentMethod;
  total: number;
  initialPhone: string;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  card: 'Card',
};

export function MockPaymentSheet({
  paymentMethod,
  total,
  initialPhone,
  isProcessing,
  onClose,
  onConfirm,
}: MockPaymentSheetProps) {
  const isWallet = paymentMethod === 'jazzcash' || paymentMethod === 'easypaisa';
  const cleanInitialPhone = initialPhone.replace(/[\s-]/g, '').trim();

  const [walletStep, setWalletStep] = useState<'account' | 'otp'>('account');
  const [walletAccount, setWalletAccount] = useState(
    /^\d{11}$/.test(cleanInitialPhone) ? cleanInitialPhone : ''
  );
  const [walletError, setWalletError] = useState<string | null>(null);
  const [otp, setOtp] = useState('1234');
  const [otpError, setOtpError] = useState<string | null>(null);

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const handleWalletNext = (e: React.FormEvent) => {
    e.preventDefault();
    const digitsOnly = walletAccount.replace(/[\s-]/g, '').trim();
    if (!/^\d{11}$/.test(digitsOnly)) {
      setWalletError('Enter an 11-digit mobile account number (for example 03001234567).');
      return;
    }
    setWalletError(null);
    setWalletStep('otp');
  };

  const handleWalletConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 4) {
      setOtpError('Enter the 4-digit demo OTP (1234).');
      return;
    }
    setOtpError(null);
    onConfirm();
  };

  const handleCardConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mock-payment-title"
      onClick={() => {
        if (!isProcessing) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-line bg-card p-6 shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="mock-payment-title"
                className="font-heading text-xl font-semibold text-ink"
              >
                {METHOD_LABELS[paymentMethod]} demo checkout
              </h2>
              <StatusBadge kind="info">Demo payment</StatusBadge>
            </div>
            <p className="mt-1 text-sm text-muted">
              Demo payment. No real money is charged.
            </p>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            aria-label="Close payment sheet"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted transition-colors hover:bg-bg hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Amount summary */}
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-bg px-4 py-3">
          <span className="text-sm font-medium text-muted">Amount to pay (demo)</span>
          <span className="font-heading text-xl font-bold text-primary">
            {formatPKR(total)}
          </span>
        </div>

        {/* Processing state (~2 seconds) */}
        {isProcessing ? (
          <div className="my-8 flex flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-soft text-primary">
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
            </div>
            <p className="mt-4 font-heading text-lg font-semibold text-ink">
              Processing demo payment...
            </p>
            <p className="mt-1 text-sm text-muted">
              Verifying item availability and sending your order to the counter.
            </p>
          </div>
        ) : isWallet ? (
          walletStep === 'account' ? (
            <form onSubmit={handleWalletNext} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="wallet-account-input"
                  className="flex items-center gap-2 text-sm font-semibold text-ink"
                >
                  <Smartphone className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{METHOD_LABELS[paymentMethod]} mobile account number</span>
                </label>
                <input
                  id="wallet-account-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  placeholder="03001234567"
                  value={walletAccount}
                  onChange={(e) => {
                    setWalletAccount(e.target.value);
                    if (walletError) setWalletError(null);
                  }}
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-base font-medium text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {walletError ? (
                  <p role="alert" className="mt-1.5 text-sm font-medium text-status-out-text">
                    {walletError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">
                    Enter any 11 digits for this demo flow.
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-5 py-3 font-heading text-base font-semibold text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Continue to demo OTP
              </button>
            </form>
          ) : (
            <form onSubmit={handleWalletConfirm} className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-soft/50 px-3.5 py-2.5 text-sm">
                <span className="font-medium text-ink">
                  Account: <span className="font-semibold">{walletAccount}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setWalletStep('account')}
                  className="font-semibold text-primary hover:underline"
                >
                  Change
                </button>
              </div>

              <div>
                <label
                  htmlFor="wallet-otp-input"
                  className="flex items-center gap-2 text-sm font-semibold text-ink"
                >
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Demo OTP code</span>
                </label>
                <input
                  id="wallet-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    if (otpError) setOtpError(null);
                  }}
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-center font-heading text-2xl font-bold tracking-[0.35em] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {otpError ? (
                  <p role="alert" className="mt-1.5 text-sm font-medium text-status-out-text">
                    {otpError}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">
                    Demo OTP 1234 is prefilled. No real SMS or charge is triggered.
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-5 py-3 font-heading text-base font-semibold text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Confirm demo payment ({formatPKR(total)})
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleCardConfirm} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="demo-card-number"
                className="flex items-center gap-2 text-sm font-semibold text-ink"
              >
                <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Demo card number</span>
              </label>
              <input
                id="demo-card-number"
                type="text"
                inputMode="numeric"
                placeholder="4242 4242 4242 4242"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="mt-2 min-h-[48px] w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-base font-medium text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="demo-card-expiry"
                  className="text-sm font-semibold text-ink"
                >
                  Expiry
                </label>
                <input
                  id="demo-card-expiry"
                  type="text"
                  placeholder="12/28"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-base font-medium text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label
                  htmlFor="demo-card-cvc"
                  className="text-sm font-semibold text-ink"
                >
                  CVC
                </label>
                <input
                  id="demo-card-cvc"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="123"
                  value={cardCvc}
                  onChange={(e) => setCardCvc(e.target.value)}
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-base font-medium text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <p className="text-xs text-muted">
              Any card details are accepted in this demo. No real card is charged.
            </p>

            <button
              type="submit"
              className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-5 py-3 font-heading text-base font-semibold text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Confirm demo payment ({formatPKR(total)})
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
