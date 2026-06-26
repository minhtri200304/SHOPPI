import type { Metadata } from 'next';

import { CheckoutPageClient } from '@/components/checkout/checkout-page-client';
import { SiteHeader } from '@/components/layout/site-header';

export const metadata: Metadata = {
  title: 'Thanh toán',
};

export default function CheckoutPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-screen py-6 sm:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Thanh toán
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Xác nhận địa chỉ nhận hàng và phương thức thanh toán.
          </p>
        </div>
        <CheckoutPageClient />
      </main>
    </>
  );
}
