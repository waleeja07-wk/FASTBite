import { seedMenuItems } from '@/lib/seedData';
import {
  MenuItem,
  MenuStatus,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
} from '@/lib/types';

const VALID_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'placed',
  'preparing',
  'ready',
  'collected',
]);

const VALID_MENU_STATUSES: ReadonlySet<MenuStatus> = new Set([
  'ready_now',
  'made_to_order',
  'out_of_stock',
]);

const VALID_PAYMENT_METHODS: ReadonlySet<PaymentMethod> = new Set([
  'jazzcash',
  'easypaisa',
  'card',
]);

const SEED_ORDER_INDEX = new Map(
  seedMenuItems.map((item, idx) => [item.id, idx])
);

export function toMillis(value: unknown): number | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'object') {
    const maybeTs = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      const ms = maybeTs.toMillis();
      return Number.isFinite(ms) ? ms : null;
    }
    if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
      return maybeTs.seconds * 1000;
    }
  }

  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isNaN(ms) ? null : ms;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  return null;
}

export function formatTimeAgo(createdAtMs: number | null, nowMs: number): string {
  if (createdAtMs === null || nowMs <= 0) {
    return 'Just now';
  }

  const diffSeconds = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000));
  if (diffSeconds < 60) {
    return 'Just now';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} min ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  const remMinutes = diffMinutes % 60;
  if (diffHours < 24) {
    return remMinutes > 0 ? `${diffHours}h ${remMinutes}m ago` : `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function normalizeOrderItems(raw: unknown): OrderItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry, idx) => ({
      id: typeof entry.id === 'string' && entry.id ? entry.id : `item-${idx}`,
      name: typeof entry.name === 'string' && entry.name ? entry.name : 'Menu item',
      price: typeof entry.price === 'number' && Number.isFinite(entry.price) ? entry.price : 0,
      qty: typeof entry.qty === 'number' && Number.isFinite(entry.qty) && entry.qty > 0 ? entry.qty : 1,
    }));
}

export function normalizeOrder(id: string, data: Record<string, unknown>): Order {
  const rawStatus = data.status;
  const status: OrderStatus =
    typeof rawStatus === 'string' && VALID_ORDER_STATUSES.has(rawStatus as OrderStatus)
      ? (rawStatus as OrderStatus)
      : 'placed';

  const rawMethod = data.paymentMethod;
  const paymentMethod: PaymentMethod =
    typeof rawMethod === 'string' && VALID_PAYMENT_METHODS.has(rawMethod as PaymentMethod)
      ? (rawMethod as PaymentMethod)
      : 'card';

  const items = normalizeOrderItems(data.items);
  const computedTotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  return {
    id,
    code:
      typeof data.code === 'string' && data.code.trim().length > 0
        ? data.code.trim()
        : id.slice(0, 4).toUpperCase(),
    customerName:
      typeof data.customerName === 'string' && data.customerName.trim().length > 0
        ? data.customerName.trim()
        : 'Student',
    phone: typeof data.phone === 'string' ? data.phone.trim() : '',
    items,
    total:
      typeof data.total === 'number' && Number.isFinite(data.total)
        ? data.total
        : computedTotal,
    estimatedMinutes:
      typeof data.estimatedMinutes === 'number' && Number.isFinite(data.estimatedMinutes)
        ? data.estimatedMinutes
        : 0,
    status,
    paid: Boolean(data.paid),
    paymentMethod,
    createdAt: data.createdAt ?? null,
    readyAt: data.readyAt ?? null,
  };
}

export function normalizeMenuItem(id: string, data: Record<string, unknown>): MenuItem {
  const rawStatus = data.status;
  const status: MenuStatus =
    typeof rawStatus === 'string' && VALID_MENU_STATUSES.has(rawStatus as MenuStatus)
      ? (rawStatus as MenuStatus)
      : 'made_to_order';

  const seedFallback = seedMenuItems.find((item) => item.id === id);

  return {
    id,
    name:
      typeof data.name === 'string' && data.name.trim().length > 0
        ? data.name.trim()
        : seedFallback?.name ?? id,
    price:
      typeof data.price === 'number' && Number.isFinite(data.price)
        ? data.price
        : seedFallback?.price ?? 0,
    category:
      typeof data.category === 'string' && data.category.trim().length > 0
        ? data.category.trim()
        : seedFallback?.category ?? 'meals',
    image:
      typeof data.image === 'string' ? data.image : seedFallback?.image ?? '',
    emoji:
      typeof data.emoji === 'string' && data.emoji.trim().length > 0
        ? data.emoji
        : seedFallback?.emoji ?? '🍽️',
    status,
    prepTimeMin:
      typeof data.prepTimeMin === 'number' && Number.isFinite(data.prepTimeMin)
        ? data.prepTimeMin
        : seedFallback?.prepTimeMin ?? 10,
  };
}

/** Sort oldest first so longest-waiting orders sit at the top of each column. */
export function sortOrdersOldestFirst(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => {
    const aMs = toMillis(a.createdAt) ?? Number.MAX_SAFE_INTEGER;
    const bMs = toMillis(b.createdAt) ?? Number.MAX_SAFE_INTEGER;
    if (aMs !== bMs) return aMs - bMs;
    return a.id.localeCompare(b.id);
  });
}

export function sortMenuItemsCanonical(items: MenuItem[]): MenuItem[] {
  return [...items].sort((a, b) => {
    const idxA = SEED_ORDER_INDEX.get(a.id);
    const idxB = SEED_ORDER_INDEX.get(b.id);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });
}
