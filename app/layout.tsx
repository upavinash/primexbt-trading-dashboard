import type { Metadata } from 'next';
import './globals.css';
import { initDb } from '@/lib/db/migrate';

// Initialize database tables on server startup
try {
  initDb();
} catch (e) {
  console.error('DB init failed:', e);
}

export const metadata: Metadata = {
  title: {
    template: '%s | Avinash Trading Dashboard',
    default: 'Avinash Trading Dashboard',
  },
  description: 'Personal PrimeXBT trading analytics dashboard for Avinash',
  robots: 'noindex, nofollow',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
