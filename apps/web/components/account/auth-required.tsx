'use client';

import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function AuthRequired({ title }: { title: string }) {
  return (
    <Card className="mx-auto max-w-xl text-center">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          Bạn cần đăng nhập để Shoppi đồng bộ dữ liệu giỏ hàng và đơn mua của
          mình.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center gap-3">
        <Button asChild>
          <Link href="/login">Đăng nhập</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/register">Tạo tài khoản</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
