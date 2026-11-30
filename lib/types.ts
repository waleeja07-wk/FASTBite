export type MenuStatus = 'ready_now' | 'made_to_order' | 'out_of_stock';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  emoji: string;
  status: MenuStatus;
  prepTimeMin: number;
}

export type OrderStatus = 'placed' | 'preparing' | 'ready' | 'collected';

export type PaymentMethod = 'jazzcash' | 'easypaisa' | 'card';

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  items: OrderItem[];
  total: number;
  estimatedMinutes: number;
  status: OrderStatus;
  paid: boolean;
  paymentMethod: PaymentMethod;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createdAt: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readyAt?: any;
}

export interface CartItem extends MenuItem {
  qty: number;
}
