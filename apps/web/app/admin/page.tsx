import type { Metadata } from 'next';

import { SiteHeader } from '@/components/layout/site-header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Quản trị',
};

export default function AdminPage() {
  return (
    <>
      <SiteHeader />
      <main className="container min-h-screen py-6 sm:py-8">
        <Card>
          <CardHeader>
            <CardTitle>Trang quản trị Shoppi</CardTitle>
            <CardDescription>
              Web đã sẵn vị trí cho admin, nhưng backend hiện chưa có
              AdminModule riêng.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm leading-7 text-muted-foreground">
            Để hoàn thiện phần này cần thêm API quản lý user, shop, sản phẩm,
            đơn hàng và các hành động khóa/mở khóa. Sau khi có endpoint, trang
            này sẽ nối vào dashboard thật.
          </CardContent>
        </Card>
      </main>
    </>
  );
}
