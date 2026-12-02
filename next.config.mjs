/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    serverComponentsExternalPackages: ['twilio', 'google-auth-library'],
  },
};

export default nextConfig;
