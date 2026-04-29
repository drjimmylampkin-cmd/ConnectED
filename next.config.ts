import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./lib/i18n/request.ts');

const isProd = process.env.NODE_ENV === 'production';

// ─── Content Security Policy ──────────────────────────────────────────────────
// In production 'unsafe-inline'/'unsafe-eval' are removed.
// The middleware.ts nonce pattern should replace __CSP_NONCE__ at request time.
const csp = isProd
  ? [
      "default-src 'self'",
      "script-src 'self' 'nonce-__CSP_NONCE__'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.anthropic.com https:",
      "media-src 'self' blob:",
      "frame-src 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ].join('; ')
  : [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https: ws: wss:",
      "media-src 'self' blob:",
      "frame-src 'none'",
    ].join('; ');

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control',    value: 'on' },
  { key: 'X-Content-Type-Options',    value: 'nosniff' },
  { key: 'X-Frame-Options',           value: 'DENY' },
  { key: 'X-XSS-Protection',          value: '1; mode=block' },
  { key: 'Referrer-Policy',           value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy',        value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ...(isProd ? [
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  ] : []),
  { key: 'Content-Security-Policy',   value: csp },
];

// ─── Config ────────────────────────────────────────────────────────────────────

const nextConfig: NextConfig = {
  // Strip "X-Powered-By: Next.js" from every response
  poweredByHeader: false,

  // Gzip all responses
  compress: true,

  // React strict mode for surfacing deprecated patterns early
  reactStrictMode: true,

  // Trusted image hostnames (extend as needed)
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.googleusercontent.com' },
      { protocol: 'https', hostname: '**.githubusercontent.com' },
      { protocol: 'https', hostname: 's3.amazonaws.com' },
      { protocol: 'https', hostname: '**.s3.amazonaws.com' },
    ],
    formats: ['image/avif', 'image/webp'],
  },

  // Security headers on every route
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
    ];
  },

  // www → apex redirect in production
  async redirects() {
    if (!isProd) return [];
    return [
      {
        source: '/(.*)',
        has: [{ type: 'host', value: 'www.connected-lms.com' }],
        destination: 'https://connected-lms.com/:path*',
        permanent: true,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
