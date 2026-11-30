import { CartItem } from './types';

/**
 * Estimates order preparation time in minutes:
 * - 2 minutes if every item is ready_now
 * - Otherwise, the largest prepTimeMin among made_to_order items,
 *   plus 2 minutes for each additional made_to_order line item.
 */
export function estimateMinutes(items: CartItem[]): number {
  if (items.length === 0) return 0;

  const madeToOrder = items.filter((item) => item.status === 'made_to_order');
  if (madeToOrder.length === 0) {
    return 2;
  }

  const maxPrep = Math.max(...madeToOrder.map((item) => item.prepTimeMin));
  return maxPrep + (madeToOrder.length - 1) * 2;
}
