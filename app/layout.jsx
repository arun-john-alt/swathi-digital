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
  icons: { icon: `${base}/favicon.svg`, apple: `${base}/apple-touch-icon.png` }, // the logo's icon (brand/build_logo.py)
  openGraph: { title: site.title, description: site.description, type: 'website' },
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#ff6a2b' };

export default function RootLayout({ children }) {
  return (
    // The inline script marks the page as scripted before anything paints, so the loading screen (Loader.jsx) shows
    // only when JavaScript is there to lift it; without JavaScript there is no loading screen at all.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* 'js': scripts run here. 'late' (9 s on): whatever was waiting on the main script shows itself anyway. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js');setTimeout(function(){document.documentElement.classList.add('late')},9000)",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
