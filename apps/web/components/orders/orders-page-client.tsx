'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';

import { AuthRequired } from '@/components/account/auth-required';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  getAccessToken,
  getOrders,
  type OrderResponse,
} from '@/lib/client-api';

const orderStatusText: Record<OrderResponse['status'], string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

export function OrdersPageClient() {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(getAccessToken());
  }, []);

  const { data, isPending, error } = useQuery({
    queryKey: ['orders'],
    queryFn: () => getOrders(token ?? ''),
    enabled: Boolean(token),
  });

  if (token === null) {
    return <AuthRequired title="Đăng nhập để xem đơn mua" />;
  }

  if (isPending) {
    return (
      <div className="grid gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="h-48" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="text-center">
        <CardHeader>
          <CardTitle>Không thể tải đơn hàng</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Hãy kiểm tra API/Redis/PostgreSQL rồi thử lại.
          </p>
        </CardContent>
      </Card>
    );
  }

  const orders = data ?? [];

  if (orders.length === 0) {
    return (
      <Card className="text-center">
        <CardHeader>
          <CardTitle>Bạn chưa có đơn hàng nào</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Khi đặt hàng thành công, đơn mua sẽ xuất hiện tại đây.
          </p>
          <Button asChild className="mt-5">
            <Link href="/products">Mua sắm ngay</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {orders.map((order) => (
        <Card key={order.id}>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">{order.shop.name}</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Mã đơn: {order.id}
              </p>
            </div>
            <Badge
              variant={order.status === 'CANCELLED' ? 'outline' : 'secondary'}
            >
              {orderStatusText[order.status]}
            </Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {order.items.map((item) => {
              const image =
                item.product.images[0]?.url ??
                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85';

              return (
                <div
                  key={item.id}
                  className="grid gap-3 sm:grid-cols-[72px_1fr_auto]"
                >
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="relative aspect-square overflow-hidden rounded-xl bg-muted"
                  >
                    <Image
                      src={image}
                      alt={item.product.name}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </Link>
                  <div>
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="font-medium hover:text-primary"
                    >
                      {item.product.name}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Số lượng: {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold">
                    {Number(item.priceAtOrder).toLocaleString('vi-VN')}₫
                  </p>
                </div>
              );
            })}
            <Separator />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Thanh toán:{' '}
                {order.payment?.method === 'COD'
                  ? 'Khi nhận hàng'
                  : order.payment?.method}
              </p>
              <p className="text-lg font-bold text-primary">
                Tổng: {Number(order.totalAmount).toLocaleString('vi-VN')}₫
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
