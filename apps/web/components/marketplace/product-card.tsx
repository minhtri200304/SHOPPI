import { MapPin, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';

const fallbackImage =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85';

export function ProductCard({
  product,
  layout = 'grid',
}: {
  product: Product;
  layout?: 'grid' | 'list';
}) {
  const price = Number(product.price);
  const rating = Number(product.shop.rating || 4.8);
  const sold = product.soldCount ?? Math.max(12, product.stock * 17);

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        'group overflow-hidden rounded-xl border bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg',
        layout === 'list' && 'flex',
      )}
    >
      <div
        className={cn(
          'relative aspect-square overflow-hidden bg-muted',
          layout === 'list' && 'aspect-auto w-40 shrink-0 sm:w-52',
        )}
      >
        <Image
          src={product.images[0]?.url ?? fallbackImage}
          alt={product.name}
          fill
          sizes={
            layout === 'list'
              ? '208px'
              : '(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw'
          }
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        {product.stock < 15 ? (
          <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-1 text-[10px] font-bold uppercase text-primary-foreground">
            Sắp hết
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-foreground sm:text-[15px]">
          {product.name}
        </h3>
        <p className="text-base font-bold text-primary sm:text-lg">
          {price.toLocaleString('vi-VN')}₫
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 text-[11px] text-muted-foreground sm:text-xs">
          <span className="flex items-center gap-1 text-amber-500">
            <Star className="size-3 fill-current" />
            {rating.toFixed(1)}
          </span>
          <span>Đã bán {sold.toLocaleString('vi-VN')}</span>
        </div>
        {layout === 'list' ? (
          <p className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
            <MapPin className="size-3" />
            {product.shop.name}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
