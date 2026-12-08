import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Netlify's deploy context (production, deploy-preview, …) is only an env var at build time,
  // so inline it for server code that must tell production apart (see src/lib/event-images.ts).
  env: { AB_DEPLOY_CONTEXT: process.env.CONTEXT ?? 'dev' },
}

export default nextConfig
