/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@shoppi/shared'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.shoppi.test',
      },
    ],
  },
};

export default nextConfig;
