import { Suspense } from 'react';
import { Inter, Bebas_Neue } from 'next/font/google';
import './globals.css';
import { auth } from '@/auth';
import AppProviders from '@/components/layout/AppProviders';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileTabBar from '@/components/layout/MobileTabBar';
import NavigationProgress from '@/components/layout/NavigationProgress';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const bebas = Bebas_Neue({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });

export const metadata = {
  metadataBase: new URL(
    process.env.APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
  ),
  title: { default: 'CineVault – Discover Movies & TV, Find Where to Watch', template: '%s · CineVault' },
  description: 'Discover trending movies and TV shows, watch official trailers, build watchlists and find legal streaming options.',
  openGraph: { siteName: 'CineVault', type: 'website' },
  // A stable conventional path supports Safari's Add to Home Screen discovery.
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }],
    apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: { capable: true, title: 'CineVault', statusBarStyle: 'black' },
};

export const viewport = {
  themeColor: '#09090B',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }) {
  const session = await auth().catch(() => null);
  return (
    <html lang="en" className={`${inter.variable} ${bebas.variable}`}>
      <body>
        <AppProviders session={session}>
          <Suspense>
            <NavigationProgress />
          </Suspense>
          <Navbar />
          <main id="main" className="min-h-[70vh]">
            {children}
          </main>
          <Footer />
          <MobileTabBar />
        </AppProviders>
      </body>
    </html>
  );
}
