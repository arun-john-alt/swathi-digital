import '@fontsource/archivo-black/400.css';
import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import './globals.css';
import { site } from '../data/site';

const base = process.env.NEXT_PUBLIC_BASE || '';

export const metadata = {
  title: site.title,
  description: site.description,
  robots: { index: false, follow: false }, // draft until the owner says to list it
  icons: { icon: `${base}/favicon.svg` },
  openGraph: { title: site.title, description: site.description, type: 'website' },
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#ff6a2b' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
