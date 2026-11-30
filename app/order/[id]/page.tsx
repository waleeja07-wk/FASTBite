import { Suspense } from 'react';
import { OrderTracker } from '@/components/tracking/OrderTracker';
import { OrderTrackingSkeleton } from '@/components/tracking/OrderTrackingSkeleton';

async function OrderTrackerLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderTracker key={id} orderId={id} />;
}

export default function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackerLoader params={params} />
    </Suspense>
  );
}
