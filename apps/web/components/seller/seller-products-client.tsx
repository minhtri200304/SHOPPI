'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { ProductGridSkeleton } from '@/components/marketplace/product-grid-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { deleteProduct, getShopProducts } from '@/lib/client-api';
import type { ProductResponse } from '@/lib/types';

export function SellerProductsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const currentShopId = searchParams.get('shopId') ?? '';
  const [shopId, setShopId] = useState(currentShopId);
  const [error, setError] = useState<string | null>(null);

  const { data, isPending } = useQuery({
    queryKey: ['seller-products', currentShopId],
    queryFn: () => getShopProducts(currentShopId),
    enabled: Boolean(currentShopId),
  });

  function handleShopSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.replace(`/seller/products?shopId=${shopId}`);
  }

  async function handleDelete(productId: string) {
    setError(null);
    try {
      await deleteProduct(productId);
      queryClient.setQueryData<ProductResponse>(
        ['seller-products', currentShopId],
        (current) =>
          current
            ? {
                ...current,
                items: current.items.filter((item) => item.id !== productId),
                pagination: {
                  ...current.pagination,
                  total: Math.max(0, current.pagination.total - 1),
                },
              }
            : current,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể xóa sản phẩm.',
      );
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleShopSubmit}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <Input
              value={shopId}
              onChange={(event) => setShopId(event.target.value)}
              placeholder="Nhập Shop ID để xem sản phẩm"
              required
            />
            <Button type="submit">Tải sản phẩm</Button>
            <Button asChild variant="outline">
              <Link href="/seller/products/new">Tạo sản phẩm</Link>
            </Button>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {!currentShopId ? (
        <Card>
          <CardHeader>
            <CardTitle>Chọn shop để bắt đầu</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Backend hiện chưa có endpoint lấy shop của seller hiện tại, nên MVP
            dùng Shop ID nhập tay.
          </CardContent>
        </Card>
      ) : isPending ? (
        <ProductGridSkeleton count={4} layout="list" />
      ) : (
        <div className="grid gap-4">
          {(data?.items ?? []).map((product) => (
            <Card key={product.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-semibold hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <Badge variant="secondary">
                      {product.status ?? 'ACTIVE'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Giá {Number(product.price).toLocaleString('vi-VN')}₫ · Tồn
                    kho {product.stock}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/seller/products/${product.id}/edit`}>
                      Sửa
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDelete(product.id)}
                  >
                    Xóa mềm
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
