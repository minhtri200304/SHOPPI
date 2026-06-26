import Link from 'next/link';

import { Button } from '@/components/ui/button';

const sellerLinks = [
  { href: '/seller', label: 'Tổng quan' },
  { href: '/seller/products', label: 'Sản phẩm' },
  { href: '/seller/products/new', label: 'Tạo sản phẩm' },
  { href: '/seller/orders', label: 'Đơn hàng' },
];

export function SellerShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container min-h-screen py-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            Kênh người bán
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Quản lý gian hàng Shoppi
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tạo sản phẩm, cập nhật tồn kho và xử lý đơn thuộc shop của bạn.
          </p>
        </div>
        <nav className="flex flex-wrap gap-2">
          {sellerLinks.map((link) => (
            <Button key={link.href} asChild variant="outline" size="sm">
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
