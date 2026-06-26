import type { Metadata } from 'next';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';

import { SiteHeader } from '@/components/layout/site-header';
import { ProductsListing } from '@/components/products/products-listing';
import { fetchProducts, productQueryKey } from '@/lib/api';
import type { ProductFilters } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Tất cả sản phẩm',
  description: 'Tìm kiếm và lọc hàng ngàn sản phẩm chính hãng trên Shoppi.',
};

function getString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parseFilters(
  searchParams: Record<string, string | string[] | undefined>,
): ProductFilters {
  const sort = getString(searchParams.sort);
  return {
    q: getString(searchParams.q),
    category: getString(searchParams.category),
    minPrice: Number(getString(searchParams.minPrice)) || undefined,
    maxPrice: Number(getString(searchParams.maxPrice)) || undefined,
    sort:
      sort === 'price_asc' || sort === 'price_desc' || sort === 'bestseller'
        ? sort
        : 'newest',
    page: Math.max(1, Number(getString(searchParams.page)) || 1),
    limit: 12,
    rating: Number(getString(searchParams.rating)) || undefined,
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const filters = parseFilters(searchParams);
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({
    queryKey: productQueryKey(filters),
    queryFn: () => fetchProducts(filters),
  });

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-8">
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ProductsListing />
        </HydrationBoundary>
      </main>
    </>
  );
}
