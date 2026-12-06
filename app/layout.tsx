import type { Metadata, Viewport } from 'next';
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

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const clean = () => {
                    const els = document.querySelectorAll('[bis_skin_checked]');
                    for (let i = 0; i < els.length; i++) {
                      els[i].removeAttribute('bis_skin_checked');
                    }
                  };
                  clean();
                  const observer = new MutationObserver(clean);
                  observer.observe(document.documentElement, {
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['bis_skin_checked']
                  });
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
