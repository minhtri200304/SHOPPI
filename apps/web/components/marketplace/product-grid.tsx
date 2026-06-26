import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';

import { ProductCard } from './product-card';

export function ProductGrid({
  products,
  layout = 'grid',
}: {
  products: Product[];
  layout?: 'grid' | 'list';
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5',
        layout === 'list' && 'grid-cols-1 md:grid-cols-1 lg:grid-cols-1',
      )}
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} layout={layout} />
      ))}
    </div>
  );
}
