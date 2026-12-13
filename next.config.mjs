// Static export for GitHub Pages. The same code and the same pages are published in two places:
//   - https://theextrahands.github.io/                 the address to share (SITE_MODE=extrahands, set by the
//     deploy workflow when the repository belongs to the "theextrahands" organisation)
//   - https://arun-john-alt.github.io/swathi-digital/  the first address, a project site under /swathi-digital
// Pages: / (The Extra Hands), /samples/ and the design samples under it; /v2/ and /v3/ only forward old links.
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
    // the full published address (for link previews, which need complete addresses)
    NEXT_PUBLIC_SITE: extraHands ? 'https://theextrahands.github.io' : 'https://arun-john-alt.github.io/swathi-digital',
  },
};

export default nextConfig;
