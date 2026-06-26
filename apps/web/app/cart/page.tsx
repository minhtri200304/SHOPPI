import type { Metadata } from 'next';

import { CartPageClient } from '@/components/cart/cart-page-client';
import { SiteHeader } from '@/components/layout/site-header';

export const metadata: Metadata = {
  title: 'Giỏ hàng',
};

export default function CartPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-screen py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Giỏ hàng của bạn
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Kiểm tra sản phẩm trước khi tiến hành thanh toán.
          </p>
        </div>
        <CartPageClient />
      </main>
    </>
  );
}
