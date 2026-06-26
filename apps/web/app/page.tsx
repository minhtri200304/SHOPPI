import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';

import { BannerCarousel } from '@/components/home/banner-carousel';
import { CategoryHighlights } from '@/components/home/category-highlights';
import { FlashSale } from '@/components/home/flash-sale';
import { SuggestedProducts } from '@/components/home/suggested-products';
import { SiteHeader } from '@/components/layout/site-header';
import { fetchProducts, productQueryKey } from '@/lib/api';

const suggestedFilters = {
  sort: 'bestseller' as const,
  page: 1,
  limit: 8,
};

export default async function HomePage() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({
    queryKey: productQueryKey(suggestedFilters),
    queryFn: () => fetchProducts(suggestedFilters),
  });

  return (
    <>
      <SiteHeader />
      <main>
        <BannerCarousel />
        <CategoryHighlights />
        <HydrationBoundary state={dehydrate(queryClient)}>
          <FlashSale />
          <SuggestedProducts filters={suggestedFilters} />
        </HydrationBoundary>
      </main>
      <footer className="mt-16 border-t bg-white">
        <div className="container flex flex-col gap-2 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <strong className="text-lg text-primary">shoppi</strong>
          <span>Mua sắm vui, giá tốt mỗi ngày.</span>
          <span>© 2026 Shoppi</span>
        </div>
      </footer>
    </>
  );
}
