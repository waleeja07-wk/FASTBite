import type { Metadata } from 'next';
import { StaffDashboard } from '@/components/staff/StaffDashboard';

export const metadata: Metadata = {
  title: 'Staff Dashboard — FASTBite',
  description: 'Live cafe order queue and menu availability controls for FASTBite staff.',
};

export default function StaffPage() {
  return <StaffDashboard />;
}
