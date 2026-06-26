'use client';

import { useQuery } from '@tanstack/react-query';
import { Flame } from 'lucide-react';
import Link from 'next/link';

import { Countdown } from '@/components/home/countdown';
import { ProductCard } from '@/components/marketplace/product-card';
import { ProductGridSkeleton } from '@/components/marketplace/product-grid-skeleton';
import { Button } from '@/components/ui/button';
import { fetchProducts, productQueryKey } from '@/lib/api';

const filters = { sort: 'price_asc' as const, page: 1, limit: 4 };

export function FlashSale() {
  const { data, isPending } = useQuery({
    queryKey: productQueryKey(filters),
    queryFn: () => fetchProducts(filters),
  });

  return (
    <section className="py-8 sm:py-10">
      <div className="container">
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Flame className="size-6 fill-primary text-primary" />
            <h2 className="text-xl font-black uppercase tracking-tight text-primary sm:text-2xl">
              Flash Sale
            </h2>
          </div>
          <Countdown />
          <Button asChild variant="link" className="ml-auto px-0">
            <Link href="/products?sort=price_asc">Xem tất cả</Link>
          </Button>
        </div>
        {isPending ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-5">
            {data?.items.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
