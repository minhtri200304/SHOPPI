'use client';

import {
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { ProductGrid } from '@/components/marketplace/product-grid';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { addCartItem, getAccessToken } from '@/lib/client-api';
import { categories, getFallbackProducts } from '@/lib/catalog';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';

const fallbackImage =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85';

export function ProductDetail({ product }: { product: Product }) {
  const images =
    product.images.length > 0 ? product.images : [{ url: fallbackImage }];
  const [selectedImage, setSelectedImage] = useState(
    images[0]?.url ?? fallbackImage,
  );
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const price = Number(product.price);
  const rating = Number(product.shop.rating || 4.8);
  const sold = product.soldCount ?? Math.max(12, product.stock * 17);
  const relatedProducts = useMemo(
    () =>
      getFallbackProducts(1, 4, product.category.slug).items.filter(
        (item) => item.slug !== product.slug,
      ),
    [product.category.slug, product.slug],
  );

  function decreaseQuantity() {
    setQuantity((current) => Math.max(1, current - 1));
  }

  function increaseQuantity() {
    setQuantity((current) => Math.min(product.stock, current + 1));
  }

  async function handleAddToCart() {
    const token = getAccessToken();
    setNotice(null);
    setError(null);

    if (!token) {
      setError('Bạn cần đăng nhập trước khi thêm sản phẩm vào giỏ hàng.');
      return;
    }

    setIsAdding(true);
    try {
      await addCartItem({
        token,
        productId: product.id,
        quantity,
      });
      setNotice('Đã thêm sản phẩm vào giỏ hàng.');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Không thể thêm sản phẩm vào giỏ hàng.',
      );
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="container">
      <nav className="mb-4 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Trang chủ
        </Link>{' '}
        /{' '}
        <Link href="/products" className="hover:text-primary">
          Sản phẩm
        </Link>{' '}
        / {product.name}
      </nav>

      <section className="grid gap-6 rounded-2xl border bg-white p-4 shadow-sm lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:p-6">
        <div className="min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
            <Image
              src={selectedImage}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 520px"
              className="object-cover"
            />
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {images.slice(0, 5).map((image, index) => (
              <button
                key={`${image.url}-${index}`}
                type="button"
                onClick={() => setSelectedImage(image.url)}
                className={cn(
                  'relative aspect-square overflow-hidden rounded-xl border bg-muted transition',
                  selectedImage === image.url &&
                    'border-primary ring-2 ring-primary/20',
                )}
                aria-label={`Xem ảnh sản phẩm ${index + 1}`}
              >
                <Image
                  src={image.url}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {notice ? (
            <Alert>
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>{error}</span>
                <Button asChild size="sm" variant="outline">
                  <Link href="/login">Đăng nhập</Link>
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Badge>Yêu thích</Badge>
            <Badge variant="secondary">Chính hãng</Badge>
            {product.stock < 15 ? (
              <Badge variant="outline">Sắp hết hàng</Badge>
            ) : null}
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1 text-amber-500">
                <Star className="size-4 fill-current" />
                {rating.toFixed(1)}
              </span>
              <span>Đã bán {sold.toLocaleString('vi-VN')}</span>
              <span>Còn {product.stock.toLocaleString('vi-VN')} sản phẩm</span>
            </div>
          </div>

          <div className="rounded-2xl bg-primary/5 p-5">
            <p className="text-3xl font-black text-primary">
              {price.toLocaleString('vi-VN')}₫
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Giá đã bao gồm VAT nếu có. Phí vận chuyển được tính khi thanh
              toán.
            </p>
          </div>

          <div className="grid gap-3 rounded-2xl border p-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <Truck className="mt-0.5 size-5 text-primary" />
              <div>
                <p className="font-semibold">Giao nhanh toàn quốc</p>
                <p className="text-muted-foreground">
                  Dự kiến nhận hàng trong 2-4 ngày.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-5 text-primary" />
              <div>
                <p className="font-semibold">Bảo vệ người mua</p>
                <p className="text-muted-foreground">
                  Đổi trả theo chính sách của Shoppi.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold">Số lượng</span>
            <div className="inline-flex items-center rounded-full border">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={decreaseQuantity}
                disabled={quantity <= 1}
                className="rounded-full"
                aria-label="Giảm số lượng"
              >
                <Minus />
              </Button>
              <span className="min-w-12 text-center text-sm font-semibold">
                {quantity}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={increaseQuantity}
                disabled={quantity >= product.stock}
                className="rounded-full"
                aria-label="Tăng số lượng"
              >
                <Plus />
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              className="rounded-full"
              onClick={() => void handleAddToCart()}
              disabled={isAdding || product.stock === 0}
            >
              <ShoppingCart data-icon="inline-start" />
              {isAdding ? 'Đang thêm...' : 'Thêm vào giỏ hàng'}
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full"
            >
              <Link href="/checkout">Mua ngay</Link>
            </Button>
          </div>

          <Separator />

          <div className="rounded-2xl border p-4">
            <p className="text-sm text-muted-foreground">Được bán bởi</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold">{product.shop.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {product.shop.description ?? 'Shop uy tín trên Shoppi'}
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full">
                <Link href={`/products/shop/${product.shop.id}`}>Xem shop</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Mô tả sản phẩm</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground">
            {product.description ??
              'Sản phẩm được chọn lọc bởi Shoppi với chất lượng ổn định, đóng gói cẩn thận và hỗ trợ đổi trả theo chính sách hiện hành.'}
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Thông tin danh mục</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
            <span>Danh mục: {product.category.name}</span>
            <span>Mã sản phẩm: {product.id}</span>
            <span>
              Nhóm nổi bật:{' '}
              {categories.find((item) => item.slug === product.category.slug)
                ?.name ?? 'Sản phẩm Shoppi'}
            </span>
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 ? (
        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">Có thể bạn cũng thích</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Gợi ý thêm từ cùng danh mục trên Shoppi
              </p>
            </div>
            <Button asChild variant="outline" className="rounded-full">
              <Link href={`/products?category=${product.category.slug}`}>
                Xem thêm
              </Link>
            </Button>
          </div>
          <ProductGrid products={relatedProducts} />
        </section>
      ) : null}
    </div>
  );
}
