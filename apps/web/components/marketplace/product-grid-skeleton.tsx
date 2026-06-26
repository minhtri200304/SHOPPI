import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function ProductGridSkeleton({
  count = 8,
  layout = 'grid',
}: {
  count?: number;
  layout?: 'grid' | 'list';
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5',
        layout === 'list' && 'grid-cols-1 md:grid-cols-1 lg:grid-cols-1',
      )}
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            'overflow-hidden rounded-xl border bg-white',
            layout === 'list' && 'flex',
          )}
        >
          <Skeleton
            className={cn(
              'aspect-square rounded-none',
              layout === 'list' && 'aspect-auto h-44 w-40 shrink-0 sm:w-52',
            )}
          />
          <div className="flex flex-1 flex-col gap-3 p-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="mt-auto h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
