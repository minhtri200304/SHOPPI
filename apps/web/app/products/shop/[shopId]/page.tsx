import type { Metadata } from 'next';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';

import { SiteHeader } from '@/components/layout/site-header';
import { ProductGrid } from '@/components/marketplace/product-grid';
import { fetchShopProducts } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Sản phẩm của shop',
};

export default async function ShopProductsPage({
  params,
}: {
  params: { shopId: string };
}) {
  const queryClient = new QueryClient();
  const filters = { page: 1, limit: 12, sort: 'newest' as const };
  const products = await fetchShopProducts(params.shopId, filters);

  queryClient.setQueryData(['shop-products', params.shopId, filters], products);

  return (
    <>
      <SiteHeader />
      <main className="container min-h-screen py-6 sm:py-8">
        <div className="mb-6 rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-muted-foreground">Shop ID</p>
          <h1 className="mt-1 break-all text-2xl font-bold tracking-tight sm:text-3xl">
            {params.shopId}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tất cả sản phẩm đang bán công khai của shop này trên Shoppi.
          </p>
        </div>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ProductGrid products={products.items} />
        </HydrationBoundary>
      </main>
    </>
  );
}
