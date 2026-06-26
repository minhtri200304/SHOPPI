'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Grid2X2, List, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import { ProductGrid } from '@/components/marketplace/product-grid';
import { ProductGridSkeleton } from '@/components/marketplace/product-grid-skeleton';
import { FilterPanel } from '@/components/products/filter-panel';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { fetchProducts, productQueryKey } from '@/lib/api';
import type { ProductFilters } from '@/lib/types';
import { cn } from '@/lib/utils';

export function ProductsListing() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const filters = useMemo<ProductFilters>(() => {
    const sort = searchParams.get('sort');
    return {
      q: searchParams.get('q') ?? undefined,
      category: searchParams.get('category') ?? undefined,
      minPrice: Number(searchParams.get('minPrice')) || undefined,
      maxPrice: Number(searchParams.get('maxPrice')) || undefined,
      sort:
        sort === 'price_asc' || sort === 'price_desc' || sort === 'bestseller'
          ? sort
          : 'newest',
      page: Math.max(1, Number(searchParams.get('page')) || 1),
      limit: 12,
      rating: Number(searchParams.get('rating')) || undefined,
    };
  }, [searchParams]);

  const { data, isFetching } = useQuery({
    queryKey: productQueryKey(filters),
    queryFn: () => fetchProducts(filters),
    placeholderData: keepPreviousData,
  });

  const visibleProducts = useMemo(() => {
    const keyword = filters.q?.trim().toLowerCase();
    return (data?.items ?? []).filter((product) => {
      const matchesRating =
        !filters.rating || Number(product.shop.rating) >= filters.rating;
      const matchesKeyword =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.shop.name.toLowerCase().includes(keyword);
      return matchesRating && matchesKeyword;
    });
  }, [data?.items, filters.q, filters.rating]);

  function makeHref(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  function updateFilters(updates: Record<string, string | undefined>) {
    router.replace(makeHref(updates), { scroll: false });
  }

  const filterPanel = (
    <FilterPanel
      key={`${filters.minPrice}-${filters.maxPrice}-${filters.category}`}
      category={filters.category}
      minPrice={filters.minPrice}
      maxPrice={filters.maxPrice}
      rating={filters.rating}
      makeHref={makeHref}
      onPriceCommit={(priceRange) => {
        const [minPrice, maxPrice] = priceRange;
        updateFilters({
          minPrice: minPrice > 0 ? minPrice.toString() : undefined,
          maxPrice: maxPrice < 10_000_000 ? maxPrice.toString() : undefined,
          page: undefined,
        });
      }}
      onRatingChange={(rating) =>
        updateFilters({
          rating: rating?.toString(),
          page: undefined,
        })
      }
    />
  );

  return (
    <div className="container">
      <nav className="mb-3 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Trang chủ
        </Link>{' '}
        / Tất cả sản phẩm
      </nav>
      <div className="mb-7">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {filters.q ? `Kết quả cho “${filters.q}”` : 'Tất cả sản phẩm'}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Khám phá sản phẩm phù hợp từ hàng ngàn shop uy tín
        </p>
      </div>

      <div className="grid items-start gap-7 lg:grid-cols-[250px_minmax(0,1fr)]">
        <div className="sticky top-28 hidden rounded-xl border bg-white p-5 lg:block">
          {filterPanel}
        </div>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 shadow-sm">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontal data-icon="inline-start" />
                  Bộ lọc
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Bộ lọc sản phẩm</SheetTitle>
                </SheetHeader>
                <div className="mt-6">{filterPanel}</div>
              </SheetContent>
            </Sheet>

            <span className="text-sm text-muted-foreground">
              {data?.pagination.total ?? 0} sản phẩm
            </span>

            <div className="ml-auto flex items-center gap-2">
              <Select
                value={filters.sort}
                onValueChange={(sort) =>
                  updateFilters({ sort, page: undefined })
                }
              >
                <SelectTrigger className="w-[160px] sm:w-[190px]">
                  <SelectValue placeholder="Sắp xếp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="bestseller">Bán chạy</SelectItem>
                    <SelectItem value="newest">Mới nhất</SelectItem>
                    <SelectItem value="price_asc">Giá thấp đến cao</SelectItem>
                    <SelectItem value="price_desc">Giá cao đến thấp</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <div className="hidden rounded-lg border p-1 sm:flex">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Hiển thị dạng lưới"
                  onClick={() => setLayout('grid')}
                  className={cn(
                    layout === 'grid' && 'bg-primary/10 text-primary',
                  )}
                >
                  <Grid2X2 />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Hiển thị dạng danh sách"
                  onClick={() => setLayout('list')}
                  className={cn(
                    layout === 'list' && 'bg-primary/10 text-primary',
                  )}
                >
                  <List />
                </Button>
              </div>
            </div>
          </div>

          {isFetching && !data ? (
            <ProductGridSkeleton count={8} layout={layout} />
          ) : visibleProducts.length > 0 ? (
            <div className={cn(isFetching && 'opacity-60 transition-opacity')}>
              <ProductGrid products={visibleProducts} layout={layout} />
            </div>
          ) : (
            <div className="grid min-h-80 place-items-center rounded-xl border bg-white p-8 text-center">
              <div>
                <h2 className="text-lg font-bold">
                  Chưa tìm thấy sản phẩm phù hợp
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Hãy thử thay đổi khoảng giá hoặc danh mục.
                </p>
                <Button asChild className="mt-5">
                  <Link href="/products">Xóa bộ lọc</Link>
                </Button>
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-center gap-2">
            <Button
              variant="outline"
              disabled={(filters.page ?? 1) <= 1}
              onClick={() =>
                updateFilters({
                  page: Math.max(1, (filters.page ?? 1) - 1).toString(),
                })
              }
            >
              Trang trước
            </Button>
            <span className="px-3 text-sm text-muted-foreground">
              Trang {filters.page ?? 1} / {data?.pagination.totalPages ?? 1}
            </span>
            <Button
              variant="outline"
              disabled={
                (filters.page ?? 1) >= (data?.pagination.totalPages ?? 1)
              }
              onClick={() =>
                updateFilters({
                  page: ((filters.page ?? 1) + 1).toString(),
                })
              }
            >
              Trang sau
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
