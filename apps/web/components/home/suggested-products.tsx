'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { ProductGrid } from '@/components/marketplace/product-grid';
import { ProductGridSkeleton } from '@/components/marketplace/product-grid-skeleton';
import { Button } from '@/components/ui/button';
import { fetchProducts, productQueryKey } from '@/lib/api';
import type { ProductFilters } from '@/lib/types';

export function SuggestedProducts({ filters }: { filters: ProductFilters }) {
  const { data, isPending } = useQuery({
    queryKey: productQueryKey(filters),
    queryFn: () => fetchProducts(filters),
  });

  return (
    <section className="bg-white py-10 sm:py-14">
      <div className="container">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">Gợi ý hôm nay</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Những sản phẩm được yêu thích trên Shoppi
            </p>
          </div>
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/products">Xem thêm</Link>
          </Button>
        </div>
        {isPending ? (
          <ProductGridSkeleton count={8} />
        ) : (
          <ProductGrid products={data?.items ?? []} />
        )}
      </div>
    </section>
  );
}
