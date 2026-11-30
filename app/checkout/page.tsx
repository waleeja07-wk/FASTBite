import type { Metadata } from 'next';
import { CheckoutFlow } from '@/components/checkout/CheckoutFlow';

export const metadata: Metadata = {
  title: 'Checkout — FASTBite',
  description: 'Review your cafe order and complete demo payment at FASTBite.',
};

export default function CheckoutPage() {
  return <CheckoutFlow />;
}
