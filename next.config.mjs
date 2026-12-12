// Static export for GitHub Pages. The same code is published in two places:
//   - https://arun-john-alt.github.io/swathi-digital/  all three versions (/, /v2/, /v3/), under /swathi-digital
//   - https://theextrahands.github.io/                 The Extra Hands alone, as the home page (SITE_MODE=extrahands,
//     set by the deploy workflow when the repository belongs to the "theextrahands" organisation; that build first
//     runs scripts/use-extra-hands-home.mjs, which makes the /v2/ page the home page).
const prod = process.env.NODE_ENV === 'production';
const extraHands = process.env.SITE_MODE === 'extrahands';
const base = prod && !extraHands ? '/swathi-digital' : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: base,
  images: { unoptimized: true },
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_BASE: base,
    // the full published address and where The Extra Hands page sits on it (for link previews)
    NEXT_PUBLIC_SITE: extraHands ? 'https://theextrahands.github.io' : 'https://arun-john-alt.github.io/swathi-digital',
    NEXT_PUBLIC_XH_PATH: extraHands ? '/' : '/v2/',
  },
};

export default nextConfig;
