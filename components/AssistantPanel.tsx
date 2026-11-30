'use client';

import Image from 'next/image';
import { FormEvent, useState } from 'react';
import { Check, Loader2, Send, Sparkles } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { useCart } from '@/context/CartContext';
import { formatPKR } from '@/lib/format';
import type { MenuItem } from '@/lib/types';

interface SuggestionItem extends MenuItem {
  qty: number;
}

interface AssistantResponse {
  reply: string;
  suggestions: SuggestionItem[];
  total: number;
}

const EXAMPLE_CHIPS = [
  'Kuch spicy do, 300 se kam',
  'Something filling for two under 500',
  'Jaldi wala snack chahiye',
] as const;

const MAX_MESSAGE_LENGTH = 300;

function isRenderableImageUrl(url: string): boolean {
  return (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('/')
  );
}

function SuggestionThumbnail({ item }: { item: SuggestionItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.image && isRenderableImageUrl(item.image) && !imgFailed) {
    return (
      <Image
        src={item.image}
        alt={item.name}
        width={48}
        height={48}
        unoptimized
        onError={() => setImgFailed(true)}
        className="h-12 w-12 shrink-0 rounded-xl bg-soft object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-soft text-2xl"
    >
      {item.emoji || '🍽️'}
    </span>
  );
}

export function AssistantPanel() {
  const { addItem } = useCart();

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);

  const submitQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    setInlineError(null);
    setUnavailable(false);
    setAddedToCart(false);

    if (trimmed.length === 0) {
      setInlineError('Please type what you would like to eat first.');
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setInlineError(`Please keep your request under ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      if (!res.ok) {
        if (res.status === 400) {
          const errData = (await res.json().catch(() => null)) as { error?: string } | null;
          setInlineError(errData?.error || 'Please check your request and try again.');
          return;
        }
        throw new Error('Assistant request failed');
      }

      const data = (await res.json()) as AssistantResponse;
      setResult(data);
    } catch {
      setResult(null);
      setUnavailable(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuery(message);
  };

  const handleChipClick = (chip: string) => {
    setMessage(chip);
    void submitQuery(chip);
  };

  const handleAddAllToCart = () => {
    if (!result || result.suggestions.length === 0) return;

    for (const suggestion of result.suggestions) {
      const menuItem: MenuItem = {
        id: suggestion.id,
        name: suggestion.name,
        price: suggestion.price,
        category: suggestion.category || 'other',
        image: suggestion.image,
        emoji: suggestion.emoji,
        status: suggestion.status,
        prepTimeMin: suggestion.prepTimeMin,
      };
      for (let i = 0; i < suggestion.qty; i += 1) {
        addItem(menuItem);
      }
    }

    setAddedToCart(true);
  };

  return (
    <section
      aria-label="Ask FASTBite AI"
      className="rounded-2xl border border-line bg-card p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-soft text-primary"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <h2 className="font-heading text-lg font-semibold text-ink">
            Ask FASTBite AI
          </h2>
        </div>
        <span className="inline-flex items-center rounded-full bg-soft px-2.5 py-0.5 text-xs font-medium text-primary">
          Powered by Gemini
        </span>
      </div>

      <p className="mt-1.5 text-sm text-muted">
        Describe what you feel like eating in English, Urdu, or Roman Urdu and add picks straight to your cart.
      </p>

      <form onSubmit={handleSubmit} className="mt-4" noValidate>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="assistant-input" className="sr-only">
            Ask FASTBite AI what to order
          </label>
          <input
            id="assistant-input"
            type="text"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (inlineError) setInlineError(null);
            }}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Try: kuch spicy do, 300 se kam"
            disabled={loading}
            className="min-h-[44px] w-full flex-1 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-onPrimary transition-colors hover:bg-primaryDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Thinking...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Ask AI</span>
              </>
            )}
          </button>
        </div>

        {inlineError && (
          <p role="alert" className="mt-2 text-xs font-medium text-status-out-text">
            {inlineError}
          </p>
        )}
      </form>

      <div className="mt-3 flex flex-wrap gap-2" aria-label="Example prompts">
        {EXAMPLE_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={loading}
            onClick={() => handleChipClick(chip)}
            className="min-h-[36px] rounded-full border border-line bg-bg px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:bg-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
          >
            {chip}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-4">
        {loading && (
          <div className="space-y-3 rounded-xl border border-line bg-bg p-4">
            <div className="h-4 w-3/4 animate-pulse rounded bg-soft" />
            <div className="h-14 w-full animate-pulse rounded-xl bg-soft" />
            <div className="h-14 w-full animate-pulse rounded-xl bg-soft" />
          </div>
        )}

        {!loading && unavailable && (
          <div
            role="status"
            className="rounded-xl border border-line bg-status-neutral-bg px-4 py-3 text-sm text-status-neutral-text"
          >
            The assistant is unavailable right now. You can still browse the menu below.
          </div>
        )}

        {!loading && !unavailable && result && (
          <div className="space-y-3 rounded-xl border border-line bg-bg p-4">
            <p className="text-sm leading-relaxed text-ink">{result.reply}</p>

            {result.suggestions.length > 0 && (
              <>
                <ul className="space-y-2">
                  {result.suggestions.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <SuggestionThumbnail item={item} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-heading text-sm font-semibold text-ink">
                              {item.name}
                            </span>
                            <StatusBadge
                              kind={item.status === 'ready_now' ? 'ready' : 'wait'}
                            >
                              {item.status === 'ready_now'
                                ? '~2 min'
                                : `~${item.prepTimeMin} min`}
                            </StatusBadge>
                          </div>
                          <p className="mt-0.5 text-xs text-muted">
                            Qty: {item.qty} &middot; {formatPKR(item.price)} each
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-ink">
                        {formatPKR(item.price * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Estimated total
                    </span>
                    <span className="font-heading text-lg font-semibold text-ink">
                      {formatPKR(result.total)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddAllToCart}
                    disabled={addedToCart}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                      addedToCart
                        ? 'bg-status-ok-bg text-status-ok-text'
                        : 'bg-primary text-onPrimary hover:bg-primaryDark'
                    }`}
                  >
                    {addedToCart ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Added to your cart</span>
                      </>
                    ) : (
                      <span>Add all to cart</span>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
