import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';

import { QueryProvider } from '@/components/providers/query-provider';

import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Shoppi - Mua sắm vui, giá tốt mỗi ngày',
    template: '%s | Shoppi',
  },
  description:
    'Khám phá sản phẩm chính hãng, ưu đãi hấp dẫn và hàng ngàn shop uy tín trên Shoppi.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={beVietnamPro.className}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
