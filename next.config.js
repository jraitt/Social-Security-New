/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Enable static export for Capacitor
  output: 'export',
  // Disable image optimization for static export
  images: {
    unoptimized: true,
  },
  // Optimize for production
  swcMinify: true,
  // Environment variables to expose to the client
  env: {
    ENABLE_ENHANCED_OPTIMIZATION: process.env.ENABLE_ENHANCED_OPTIMIZATION || 'true',
    ENABLE_PRESENT_VALUE: process.env.ENABLE_PRESENT_VALUE || 'true',
    ENABLE_PROJECTIONS: process.env.ENABLE_PROJECTIONS || 'true',
  },
}

module.exports = nextConfig
