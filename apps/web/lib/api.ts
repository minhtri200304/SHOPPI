import type { ProductFilters, ProductResponse } from '@/lib/types';
import { getFallbackProductBySlug, getFallbackProducts } from '@/lib/catalog';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.API_URL ??
  'http://localhost:3001/api';

export function productQueryKey(filters: ProductFilters) {
  return ['products', filters] as const;
}

export function productDetailQueryKey(slug: string) {
  return ['products', 'detail', slug] as const;
}

export async function fetchProducts(
  filters: ProductFilters = {},
): Promise<ProductResponse> {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.minPrice !== undefined)
    params.set('minPrice', filters.minPrice.toString());
  if (filters.maxPrice !== undefined)
    params.set('maxPrice', filters.maxPrice.toString());
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.page) params.set('page', filters.page.toString());
  if (filters.limit) params.set('limit', filters.limit.toString());

  try {
    const response = await fetch(`${API_URL}/products?${params.toString()}`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) {
      throw new Error(`API responded with ${response.status}`);
    }
    return (await response.json()) as ProductResponse;
  } catch {
    return getFallbackProducts(
      filters.page ?? 1,
      filters.limit ?? 12,
      filters.category,
    );
  }
}

export async function fetchProductBySlug(slug: string) {
  try {
    const response = await fetch(`${API_URL}/products/${slug}`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) {
      throw new Error(`API responded with ${response.status}`);
    }
    return await response.json();
  } catch {
    return getFallbackProductBySlug(slug);
  }
}

export async function fetchShopProducts(
  shopId: string,
  filters: ProductFilters = {},
): Promise<ProductResponse> {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.minPrice !== undefined)
    params.set('minPrice', filters.minPrice.toString());
  if (filters.maxPrice !== undefined)
    params.set('maxPrice', filters.maxPrice.toString());
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.page) params.set('page', filters.page.toString());
  if (filters.limit) params.set('limit', filters.limit.toString());

  try {
    const response = await fetch(
      `${API_URL}/products/shop/${shopId}?${params.toString()}`,
      {
        next: { revalidate: 60 },
      },
    );
    if (!response.ok) {
      throw new Error(`API responded with ${response.status}`);
    }
    return (await response.json()) as ProductResponse;
  } catch {
    return getFallbackProducts(
      filters.page ?? 1,
      filters.limit ?? 12,
      filters.category,
    );
  }
}
