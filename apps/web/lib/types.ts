export interface ProductImage {
  id?: string;
  url: string;
  order?: number;
}

export interface ProductShop {
  id: string;
  name: string;
  slug: string;
  rating: number | string;
  description?: string | null;
  status?: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number | string;
  stock: number;
  status?: 'ACTIVE' | 'HIDDEN' | 'DELETED';
  createdAt?: string;
  images: ProductImage[];
  shop: ProductShop;
  category: ProductCategory;
  soldCount?: number;
}

export interface ProductResponse {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProductFilters {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'price_asc' | 'price_desc' | 'newest' | 'bestseller';
  page?: number;
  limit?: number;
  rating?: number;
}
