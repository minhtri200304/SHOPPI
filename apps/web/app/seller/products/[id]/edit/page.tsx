import type { Metadata } from 'next';

import { SiteHeader } from '@/components/layout/site-header';
import { ProductForm } from '@/components/seller/product-form';
import { SellerShell } from '@/components/seller/seller-shell';

export const metadata: Metadata = {
  title: 'Sửa sản phẩm',
};

export default function EditSellerProductPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <>
      <SiteHeader />
      <SellerShell>
        <ProductForm mode="edit" productId={params.id} />
      </SellerShell>
    </>
  );
}
