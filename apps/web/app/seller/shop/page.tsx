import type { Metadata } from 'next';

import { SiteHeader } from '@/components/layout/site-header';
import { SellerShell } from '@/components/seller/seller-shell';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Thiết lập shop',
};

export default function SellerShopPage() {
  return (
    <>
      <SiteHeader />
      <SellerShell>
        <Card>
          <CardHeader>
            <CardTitle>Thiết lập shop</CardTitle>
            <CardDescription>
              Phần web đã có vị trí cho quản lý shop, nhưng backend hiện chưa có
              ShopModule public/private.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm leading-7 text-muted-foreground">
            Bước backend tiếp theo nên thêm API `GET /shops/me`, `PATCH
            /shops/:id`, `GET /shops/:slug` để web có thể chỉnh tên, mô tả,
            trạng thái và ảnh đại diện shop.
          </CardContent>
        </Card>
      </SellerShell>
    </>
  );
}
