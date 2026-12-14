/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  allowedDevOrigins: [
    '**.run.app',
    '**.aistudio.google.com',
    'aistudio.google.com',
    '**.usercontent.goog',
    '127.0.0.1',
    'localhost',
  ],
  devIndicators: false,
  // Enable WebGL and audio context for Phaser
  experimental: {
    // Allow WebGL canvas rendering
    webVitalsAttribution: ['CLS', 'LCP'],
  },
};

module.exports = nextConfig;
