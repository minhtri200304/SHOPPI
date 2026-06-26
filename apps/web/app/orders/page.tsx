import type { Metadata } from 'next';

import { SiteHeader } from '@/components/layout/site-header';
import { OrdersPageClient } from '@/components/orders/orders-page-client';

export const metadata: Metadata = {
  title: 'Đơn mua',
};

export default function OrdersPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-screen py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Đơn mua của tôi
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Theo dõi trạng thái xử lý, giao hàng và thanh toán.
          </p>
        </div>
        <OrdersPageClient />
      </main>
    </>
  );
}
