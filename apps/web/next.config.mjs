/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@saymyname/contracts', '@saymyname/validation', '@saymyname/design-tokens'],
  ...(process.env.NODE_ENV !== 'production' ? { devIndicators: false } : {}),
  ...(process.env.NODE_ENV === 'production'
    ? {
        experimental: {
          workerThreads: false,
          cpus: 1,
        },
      }
    : {}),
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), geolocation=(), microphone=(self)',
          },
        ],
      },
    ];
  },
  async rewrites() {
    const defaultLocal = 'http://127.0.0.1:4000';
    const backendUrl =
      process.env.API_BACKEND_URL ||
      (process.env.NODE_ENV === 'production'
        ? process.env.NEXT_PUBLIC_API_ORIGIN || defaultLocal
        : defaultLocal);
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
