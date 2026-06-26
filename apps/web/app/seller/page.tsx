import type { Metadata } from 'next';
import Link from 'next/link';

import { SiteHeader } from '@/components/layout/site-header';
import { SellerShell } from '@/components/seller/seller-shell';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Kênh người bán',
};

export default function SellerHomePage() {
  return (
    <>
      <SiteHeader />
      <SellerShell>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Sản phẩm</CardTitle>
              <CardDescription>
                Tạo, sửa, ẩn hoặc xóa mềm sản phẩm.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/seller/products">Quản lý sản phẩm</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Đơn hàng</CardTitle>
              <CardDescription>
                Xem đơn thuộc shop và cập nhật trạng thái.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/seller/orders">Xử lý đơn hàng</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Thiết lập shop</CardTitle>
              <CardDescription>
                ShopModule chưa có API riêng, phần này là placeholder.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link href="/seller/shop">Xem ghi chú</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </SellerShell>
    </>
  );
}
