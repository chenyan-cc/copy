/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 配置 WebSocket 用于局域网访问
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
}

export default nextConfig
