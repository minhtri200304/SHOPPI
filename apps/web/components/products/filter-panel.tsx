'use client';

import { ChevronRight, Star } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { categories } from '@/lib/catalog';
import { cn } from '@/lib/utils';

export function FilterPanel({
  category,
  minPrice,
  maxPrice,
  rating,
  onPriceCommit,
  onRatingChange,
  makeHref,
}: {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  onPriceCommit: (value: [number, number]) => void;
  onRatingChange: (rating?: number) => void;
  makeHref: (updates: Record<string, string | undefined>) => string;
}) {
  const [price, setPrice] = useState<[number, number]>([
    minPrice ?? 0,
    maxPrice ?? 10_000_000,
  ]);

  function normalizePriceRange(value: number[]): [number, number] {
    return [value[0] ?? 0, value[1] ?? 10_000_000];
  }

  return (
    <aside className="flex flex-col gap-6">
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide">
          Danh mục
        </h2>
        <div className="flex flex-col gap-1">
          <Link
            href={makeHref({ category: undefined, page: undefined })}
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-muted',
              !category && 'bg-primary/10 text-primary',
            )}
          >
            Tất cả sản phẩm
          </Link>
          {categories.map((item) => (
            <div key={item.slug}>
              <Link
                href={makeHref({
                  category: item.slug,
                  page: undefined,
                })}
                className={cn(
                  'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-muted',
                  category === item.slug && 'bg-primary/10 text-primary',
                )}
              >
                {item.name}
                <ChevronRight className="size-4" />
              </Link>
              {category === item.slug ? (
                <div className="ml-4 flex flex-col border-l pl-3">
                  {item.children.map((child) => (
                    <span
                      key={child}
                      className="py-1.5 text-xs text-muted-foreground"
                    >
                      {child}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-5 text-sm font-bold uppercase tracking-wide">
          Khoảng giá
        </h2>
        <Slider
          min={0}
          max={10_000_000}
          step={100_000}
          value={price}
          onValueChange={(value) => setPrice(normalizePriceRange(value))}
          onValueCommit={(value) => onPriceCommit(normalizePriceRange(value))}
          aria-label="Khoảng giá"
        />
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border bg-white px-2 py-2">
            Từ {price[0].toLocaleString('vi-VN')}₫
          </div>
          <div className="rounded-lg border bg-white px-2 py-2">
            Đến {price[1].toLocaleString('vi-VN')}₫
          </div>
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide">
          Đánh giá
        </h2>
        <div className="flex flex-col gap-1">
          {[4, 3].map((value) => (
            <Button
              key={value}
              variant="ghost"
              onClick={() =>
                onRatingChange(rating === value ? undefined : value)
              }
              className={cn(
                'justify-start px-3',
                rating === value && 'bg-primary/10 text-primary',
              )}
            >
              <span className="flex text-amber-500">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={cn('size-4', index < value && 'fill-current')}
                  />
                ))}
              </span>
              {value} sao trở lên
            </Button>
          ))}
        </div>
      </div>
    </aside>
  );
}
