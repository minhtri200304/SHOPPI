'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';

import { AuthRequired } from '@/components/account/auth-required';
import { ProductGridSkeleton } from '@/components/marketplace/product-grid-skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  getAccessToken,
  getCart,
  removeCartItem,
  type CartResponse,
} from '@/lib/client-api';

const cartQueryKey = ['cart'] as const;

export function CartPageClient() {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setToken(getAccessToken());
  }, []);

  const { data, isPending } = useQuery({
    queryKey: cartQueryKey,
    queryFn: () => getCart(token ?? ''),
    enabled: Boolean(token),
  });

  async function handleRemove(productId: string) {
    if (!token) return;
    setError(null);
    try {
      const nextCart = await removeCartItem({ productId, token });
      queryClient.setQueryData<CartResponse>(cartQueryKey, nextCart);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể xóa sản phẩm khỏi giỏ.',
      );
    }
  }

  if (token === null) {
    return <AuthRequired title="Đăng nhập để xem giỏ hàng" />;
  }

  if (isPending) {
    return <ProductGridSkeleton count={3} layout="list" />;
  }

  const cart = data ?? { items: [], totalAmount: 0 };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {cart.items.length === 0 ? (
          <Card className="text-center">
            <CardHeader>
              <CardTitle>Giỏ hàng đang trống</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Dạo một vòng Shoppi và thêm vài món yêu thích nhé.
              </p>
              <Button asChild className="mt-5">
                <Link href="/products">Tiếp tục mua sắm</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          cart.items.map((item) => {
            const image =
              item.product.images[0]?.url ??
              'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85';
            const price = Number(item.product.price);

            return (
              <Card key={item.productId}>
                <CardContent className="grid gap-4 p-4 sm:grid-cols-[120px_1fr_auto]">
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="relative aspect-square overflow-hidden rounded-xl bg-muted"
                  >
                    <Image
                      src={image}
                      alt={item.product.name}
                      fill
                      sizes="120px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="font-semibold hover:text-primary"
                    >
                      {item.product.name}
                    </Link>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Số lượng: {item.quantity}
                    </p>
                    <p className="mt-2 font-bold text-primary">
                      {price.toLocaleString('vi-VN')}₫
                    </p>
                  </div>
                  <div className="flex flex-col items-start justify-between gap-3 sm:items-end">
                    <p className="font-bold">
                      {item.subtotal.toLocaleString('vi-VN')}₫
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleRemove(item.productId)}
                    >
                      Xóa
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <Card className="h-fit lg:sticky lg:top-28">
        <CardHeader>
          <CardTitle>Tóm tắt giỏ hàng</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex justify-between text-sm">
            <span>Tạm tính</span>
            <span>{cart.totalAmount.toLocaleString('vi-VN')}₫</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Phí vận chuyển</span>
            <span>Tính khi thanh toán</span>
          </div>
          <Separator />
          <div className="flex justify-between text-lg font-bold">
            <span>Tổng cộng</span>
            <span className="text-primary">
              {cart.totalAmount.toLocaleString('vi-VN')}₫
            </span>
          </div>
          <Button asChild size="lg" disabled={cart.items.length === 0}>
            <Link href="/checkout">Thanh toán</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
