import type { Metadata } from 'next';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import { notFound } from 'next/navigation';

import { SiteHeader } from '@/components/layout/site-header';
import { ProductDetail } from '@/components/products/product-detail';
import { fetchProductBySlug, productDetailQueryKey } from '@/lib/api';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await fetchProductBySlug(params.slug);

  if (!product) {
    return {
      title: 'Không tìm thấy sản phẩm',
    };
  }

  return {
    title: product.name,
    description:
      product.description ??
      `Mua ${product.name} chính hãng trên Shoppi với nhiều ưu đãi hấp dẫn.`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const queryClient = new QueryClient();
  const product = await fetchProductBySlug(params.slug);

  if (!product) {
    notFound();
  }

  queryClient.setQueryData(productDetailQueryKey(params.slug), product);

  return (
    <>
      <SiteHeader />
      <main className="min-h-screen py-6 sm:py-8">
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ProductDetail product={product} />
        </HydrationBoundary>
      </main>
    </>
  );
}
