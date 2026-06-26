import type { Metadata } from 'next';

import { SiteHeader } from '@/components/layout/site-header';
import { SellerOrdersClient } from '@/components/seller/seller-orders-client';
import { SellerShell } from '@/components/seller/seller-shell';

export const metadata: Metadata = {
  title: 'Đơn hàng seller',
};

export default function SellerOrdersPage() {
  return (
    <>
      <SiteHeader />
      <SellerShell>
        <SellerOrdersClient />
      </SellerShell>
    </>
  );
}
