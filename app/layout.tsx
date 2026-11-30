import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import { Suspense } from 'react';
import { FloatingNav } from '@/components/FloatingNav';
import { CartProvider } from '@/context/CartContext';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-poppins',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'FASTBite — FAST NUCES Peshawar Cafe',
  description: 'Skip the line at FAST NUCES Peshawar cafe. Pre-order food and pick up when ready.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg text-ink font-sans">
        <CartProvider>
          <Suspense fallback={null}>
            <FloatingNav />
          </Suspense>
          <main className="min-h-screen px-4 pb-28 pt-16 md:pb-8 md:pl-24 md:pr-8 md:pt-8">
            {children}
          </main>
        </CartProvider>
      </body>
    </html>
  );
}
