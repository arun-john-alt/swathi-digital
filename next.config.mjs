// Static export for GitHub Pages (a project site lives under /swathi-digital).
const base = process.env.NODE_ENV === 'production' ? '/swathi-digital' : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: base,
  images: { unoptimized: true },
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE: base },
};

export default nextConfig;
