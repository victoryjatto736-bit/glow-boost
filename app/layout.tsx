import type { Metadata, Viewport } from 'next';
import './globals.css';
import WhatsAppButton from '@/components/WhatsAppButton';
import WelcomePopup from '@/components/WelcomePopup';
import RefCatcher from '@/components/RefCatcher';
import { getSettings } from '@/lib/settings';

// Fonts load in the browser from Google Fonts (not at build time, so builds never fail on a font download).
const FONTS = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

const name = process.env.NEXT_PUBLIC_SITE_NAME || 'GlowBoost';

export const metadata: Metadata = {
  title: { default: `${name} — Your Social Growth, Beautifully Boosted`, template: `%s · ${name}` },
  description: 'Boost followers, likes and views on Instagram, TikTok, X, YouTube and more. Fund your wallet and order in seconds.',
  openGraph: { images: ['/brand/logo.png'], siteName: name, type: 'website' },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
};

export const viewport: Viewport = { themeColor: '#C2255C' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        {children}
        <RefCatcher />
        <WhatsAppButton number={s.whatsapp} />
        <WelcomePopup siteName={s.site_name} message={s.popup_message} whatsapp={s.whatsapp} />
      </body>
    </html>
  );
}
