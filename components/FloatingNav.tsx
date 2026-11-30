'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, LayoutDashboard, ReceiptText, ShoppingCart } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useCart } from '@/context/CartContext';

const LAST_ORDER_KEY = 'fastbite-last-order';

export function FloatingNav() {
  const pathname = usePathname();
  const { count } = useCart();
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  useEffect(() => {
    const syncLastOrder = () => {
      try {
        const stored = window.localStorage.getItem(LAST_ORDER_KEY);
        setLastOrderId(stored && stored.trim().length > 0 ? stored : null);
      } catch {
        setLastOrderId(null);
      }
    };

    syncLastOrder();
    window.addEventListener('storage', syncLastOrder);
    return () => window.removeEventListener('storage', syncLastOrder);
  }, [pathname]);

  const isMenuActive = pathname === '/';
  const isOrderActive = pathname.startsWith('/order');
  const isCartActive = pathname.startsWith('/checkout');
  const isStaffActive = pathname.startsWith('/staff');

  const navLinkBase =
    'group relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

  const getItemStyle = (active: boolean) =>
    active
      ? 'bg-primary text-onPrimary'
      : 'text-ink hover:bg-soft';

  return (
    <>
      {/* Desktop / Tablet vertical floating dock (md and up) */}
      <nav
        aria-label="Primary navigation"
        className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2 rounded-2xl border border-line bg-card p-2 shadow-lg md:flex"
      >
        <Link
          href="/"
          aria-label="FASTBite home"
          className="group relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Logo compact />
          <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-nav px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            FASTBite
          </span>
        </Link>

        <Link
          href="/"
          aria-label="Menu"
          aria-current={isMenuActive ? 'page' : undefined}
          className={`${navLinkBase} ${getItemStyle(isMenuActive)}`}
        >
          <Home className="h-5 w-5" />
          <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-nav px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Menu
          </span>
        </Link>

        {lastOrderId ? (
          <Link
            href={`/order/${lastOrderId}`}
            aria-label="My order"
            aria-current={isOrderActive ? 'page' : undefined}
            className={`${navLinkBase} ${getItemStyle(isOrderActive)}`}
          >
            <ReceiptText className="h-5 w-5" />
            <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-nav px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              My order
            </span>
          </Link>
        ) : (
          <button
            type="button"
            aria-label="My order (No order yet)"
            aria-disabled="true"
            className="group relative flex min-h-[44px] min-w-[44px] cursor-not-allowed items-center justify-center rounded-xl text-muted opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ReceiptText className="h-5 w-5" />
            <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-nav px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              No order yet
            </span>
          </button>
        )}

        <Link
          href="/checkout"
          aria-label={`Cart (${count} items)`}
          aria-current={isCartActive ? 'page' : undefined}
          className={`${navLinkBase} ${getItemStyle(isCartActive)}`}
        >
          <ShoppingCart className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-onPrimary ring-2 ring-card">
              {count}
            </span>
          )}
          <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-nav px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Cart
          </span>
        </Link>

        <div className="my-1 h-px w-8 bg-line" role="separator" />

        <Link
          href="/staff"
          aria-label="Staff dashboard"
          aria-current={isStaffActive ? 'page' : undefined}
          className={`${navLinkBase} ${getItemStyle(isStaffActive)}`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-nav px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Staff
          </span>
        </Link>
      </nav>

      {/* Mobile top-left compact logo chip */}
      <div className="fixed left-4 top-4 z-40 md:hidden">
        <Link
          href="/"
          aria-label="FASTBite home"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-line bg-card px-2.5 py-1.5 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Logo compact />
        </Link>
      </div>

      {/* Mobile bottom floating horizontal dock (below md) */}
      <nav
        aria-label="Mobile primary navigation"
        className="fixed bottom-4 left-4 right-4 z-40 mx-auto flex max-w-[380px] items-center justify-around rounded-2xl border border-line bg-card px-2 py-1.5 shadow-lg md:hidden"
      >
        <Link
          href="/"
          aria-label="Menu"
          aria-current={isMenuActive ? 'page' : undefined}
          className={`flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${getItemStyle(
            isMenuActive
          )}`}
        >
          <Home className="h-4 w-4" />
          <span className="text-[11px] font-medium leading-none">Menu</span>
        </Link>

        {lastOrderId ? (
          <Link
            href={`/order/${lastOrderId}`}
            aria-label="My order"
            aria-current={isOrderActive ? 'page' : undefined}
            className={`flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${getItemStyle(
              isOrderActive
            )}`}
          >
            <ReceiptText className="h-4 w-4" />
            <span className="text-[11px] font-medium leading-none">My order</span>
          </Link>
        ) : (
          <button
            type="button"
            aria-label="My order (No order yet)"
            aria-disabled="true"
            title="No order yet"
            className="flex min-h-[44px] min-w-[64px] cursor-not-allowed flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-muted opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <ReceiptText className="h-4 w-4" />
            <span className="text-[11px] font-medium leading-none">My order</span>
          </button>
        )}

        <Link
          href="/checkout"
          aria-label={`Cart (${count} items)`}
          aria-current={isCartActive ? 'page' : undefined}
          className={`relative flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${getItemStyle(
            isCartActive
          )}`}
        >
          <ShoppingCart className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute right-2 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-onPrimary ring-2 ring-card">
              {count}
            </span>
          )}
          <span className="text-[11px] font-medium leading-none">Cart</span>
        </Link>

        <Link
          href="/staff"
          aria-label="Staff dashboard"
          aria-current={isStaffActive ? 'page' : undefined}
          className={`flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${getItemStyle(
            isStaffActive
          )}`}
        >
          <LayoutDashboard className="h-4 w-4" />
          <span className="text-[11px] font-medium leading-none">Staff</span>
        </Link>
      </nav>
    </>
  );
}
