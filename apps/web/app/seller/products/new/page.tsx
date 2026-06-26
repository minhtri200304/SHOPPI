import type { Metadata } from 'next';

import { SiteHeader } from '@/components/layout/site-header';
import { ProductForm } from '@/components/seller/product-form';
import { SellerShell } from '@/components/seller/seller-shell';

export const metadata: Metadata = {
  title: 'Tạo sản phẩm',
};

export default function NewSellerProductPage() {
  return (
    <>
      <SiteHeader />
      <SellerShell>
        <ProductForm mode="create" />
      </SellerShell>
    </>
  );
}
