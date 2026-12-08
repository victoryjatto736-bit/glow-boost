import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import WhatsAppButton from '@/components/WhatsAppButton';
import { getSettings } from '@/lib/settings';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--font-display' });
const body = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-body' });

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
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <WhatsAppButton number={s.whatsapp} />
      </body>
    </html>
  );
}
