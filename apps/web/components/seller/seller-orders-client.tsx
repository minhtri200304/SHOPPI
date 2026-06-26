'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getSellerOrders,
  updateOrderStatus,
  type OrderResponse,
} from '@/lib/client-api';

const sellerOrderQueryKey = ['seller-orders'] as const;

const orderStatusText: Record<OrderResponse['status'], string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

export function SellerOrdersClient() {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery({
    queryKey: sellerOrderQueryKey,
    queryFn: getSellerOrders,
  });

  async function handleStatusChange(
    orderId: string,
    status: OrderResponse['status'],
  ) {
    const updated = await updateOrderStatus({ orderId, status });
    queryClient.setQueryData<OrderResponse[]>(
      sellerOrderQueryKey,
      (orders) =>
        orders?.map((order) => (order.id === updated.id ? updated : order)) ??
        [],
    );
  }

  if (isPending) {
    return (
      <div className="grid gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="h-40" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Không thể tải đơn seller</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Hãy đăng nhập bằng tài khoản SELLER/ADMIN và kiểm tra API.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {(data ?? []).map((order) => (
        <Card key={order.id}>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">{order.shop.name}</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Mã đơn: {order.id}
              </p>
            </div>
            <Badge variant="secondary">{orderStatusText[order.status]}</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-2 text-sm text-muted-foreground">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>
                  <span>
                    {Number(item.priceAtOrder).toLocaleString('vi-VN')}₫
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-bold text-primary">
                Tổng {Number(order.totalAmount).toLocaleString('vi-VN')}₫
              </p>
              <div className="flex gap-2">
                <Select
                  value={order.status}
                  onValueChange={(value: OrderResponse['status']) =>
                    void handleStatusChange(order.id, value)
                  }
                >
                  <SelectTrigger className="w-[190px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="PENDING">Chờ xác nhận</SelectItem>
                      <SelectItem value="CONFIRMED">Đã xác nhận</SelectItem>
                      <SelectItem value="SHIPPING">Đang giao</SelectItem>
                      <SelectItem value="DELIVERED">Đã giao</SelectItem>
                      <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" disabled>
                  In đơn
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      {(data ?? []).length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            Chưa có đơn hàng nào thuộc shop của bạn.
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
