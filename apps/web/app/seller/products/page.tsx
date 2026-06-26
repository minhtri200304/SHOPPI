import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SiteHeader } from '@/components/layout/site-header';
import { SellerProductsClient } from '@/components/seller/seller-products-client';
import { SellerShell } from '@/components/seller/seller-shell';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Quản lý sản phẩm',
};

export default function SellerProductsPage() {
  return (
    <>
      <SiteHeader />
      <SellerShell>
        <Suspense fallback={<Card className="h-48" />}>
          <SellerProductsClient />
        </Suspense>
      </SellerShell>
    </>
  );
}
