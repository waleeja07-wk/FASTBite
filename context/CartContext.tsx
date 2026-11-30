'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { estimateMinutes } from '@/lib/estimate';
import { CartItem, MenuItem } from '@/lib/types';

const CART_STORAGE_KEY = 'fastbite-cart';
const CART_EVENT = 'fastbite-cart-change';
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

function readCartSnapshot(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_CART;
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function subscribeCart(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

function writeCart(nextItems: CartItem[]) {
  try {
    const serialized = JSON.stringify(nextItems);
    cachedRaw = serialized;
    cachedParsed = nextItems;
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  estimatedMinutes: number;
  addItem: (item: MenuItem) => void;
  removeItem: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    readCartSnapshot,
    getServerSnapshot
  );

  const addItem = useCallback((item: MenuItem) => {
    if (item.status === 'out_of_stock') return;
    const current = readCartSnapshot();
    const existing = current.find((entry) => entry.id === item.id);
    const next = existing
      ? current.map((entry) =>
          entry.id === item.id ? { ...entry, qty: entry.qty + 1 } : entry
        )
      : [...current, { ...item, qty: 1 }];
    writeCart(next);
  }, []);

  const removeItem = useCallback((id: string) => {
    const current = readCartSnapshot();
    writeCart(current.filter((entry) => entry.id !== id));
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    const current = readCartSnapshot();
    if (qty <= 0) {
      writeCart(current.filter((entry) => entry.id !== id));
      return;
    }
    writeCart(
      current.map((entry) => (entry.id === id ? { ...entry, qty } : entry))
    );
  }, []);

  const clear = useCallback(() => {
    writeCart(EMPTY_CART);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, item) => sum + item.qty, 0);
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    return {
      items,
      count,
      total,
      estimatedMinutes: estimateMinutes(items),
      addItem,
      removeItem,
      setQty,
      clear,
    };
  }, [items, addItem, removeItem, setQty, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
