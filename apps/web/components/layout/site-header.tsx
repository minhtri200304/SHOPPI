import { Heart, Search, ShoppingBag, UserRound } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <div className="bg-primary text-primary-foreground">
        <div className="container flex h-8 items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <Link href="/seller" className="hover:underline">
              Kênh người bán
            </Link>
            <Link href="/admin" className="hover:underline">
              Quản trị
            </Link>
          </div>
          <Link href="/orders" className="hover:underline">
            Đơn mua của tôi
          </Link>
        </div>
      </div>
      <div className="container flex h-16 items-center gap-4 lg:h-20">
        <Link
          href="/"
          className="shrink-0 text-2xl font-black tracking-tight text-primary lg:text-3xl"
        >
          shoppi
        </Link>
        <form action="/products" className="relative hidden flex-1 md:block">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Tìm kiếm sản phẩm"
            name="q"
            placeholder="Tìm kiếm sản phẩm, thương hiệu và shop"
            className="h-11 w-full rounded-full border bg-muted/40 pl-12 pr-28 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
          <Button
            type="submit"
            className="absolute right-1 top-1 h-9 rounded-full px-6"
          >
            Tìm kiếm
          </Button>
        </form>
        <nav className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Sản phẩm yêu thích">
            <Heart />
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="Tài khoản">
            <Link href="/login">
              <UserRound />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon" aria-label="Giỏ hàng">
            <Link href="/cart">
              <ShoppingBag />
            </Link>
          </Button>
        </nav>
      </div>
      <form action="/products" className="container pb-3 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Tìm kiếm sản phẩm"
            name="q"
            placeholder="Tìm sản phẩm trên Shoppi"
            className="h-10 w-full rounded-full border bg-muted/40 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />
        </div>
      </form>
    </header>
  );
}
