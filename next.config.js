/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: true,
  },
  images: {
    domains: ['npntpmxkfyyniutgaoko.supabase.co'],
  },
}

module.exports = nextConfig

