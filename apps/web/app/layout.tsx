import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Poppins } from 'next/font/google';
import { Providers } from '@/lib/providers';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: { default: 'Kabi Delivery', template: '%s - Kabi Delivery' },
  description:
    'Commandes, trajets, colis et services de proximité à Kinshasa, Goma, Bukavu et Bunia.',
  icons: { icon: '/favicon-48.png', apple: '/favicon-512.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`${poppins.variable} min-h-screen font-sans antialiased`}>
        <Providers>
          <Suspense>{children}</Suspense>
        </Providers>
      </body>
    </html>
  );
}
