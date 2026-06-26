import { SiteHeader } from '@/components/layout/site-header';
import { ProductGridSkeleton } from '@/components/marketplace/product-grid-skeleton';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProductsLoading() {
  return (
    <>
      <SiteHeader />
      <main className="container py-8">
        <Skeleton className="mb-3 h-4 w-48" />
        <Skeleton className="mb-8 h-9 w-72" />
        <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
          <div className="hidden flex-col gap-5 lg:flex">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <div className="flex flex-col gap-5">
            <Skeleton className="h-14 w-full" />
            <ProductGridSkeleton count={8} />
          </div>
        </div>
      </main>
    </>
  );
}
