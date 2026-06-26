import type { Product } from '@/lib/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

const ACCESS_TOKEN_KEY = 'shoppi.accessToken';
const REFRESH_TOKEN_KEY = 'shoppi.refreshToken';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ProductWriteInput {
  shopId?: string;
  categoryId?: string;
  name?: string;
  slug?: string;
  description?: string;
  price?: number;
  stock?: number;
  status?: 'ACTIVE' | 'HIDDEN';
  images?: string[];
}

export interface CartProduct {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  stock: number;
  shopId: string;
  images: Array<{ url: string }>;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product: CartProduct;
  subtotal: number;
}

export interface CartResponse {
  items: CartItem[];
  totalAmount: number;
  updatedAt?: string;
}

export interface OrderItem {
  id: string;
  quantity: number;
  priceAtOrder: number | string;
  product: Pick<Product, 'id' | 'name' | 'slug'> & {
    images: Array<{ url: string }>;
  };
}

export interface OrderResponse {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';
  totalAmount: number | string;
  addressSnapshot: Record<string, unknown>;
  voucherCode?: string | null;
  createdAt: string;
  shop: {
    id: string;
    name: string;
    slug: string;
  };
  payment?: {
    id: string;
    method: 'VNPAY' | 'MOMO' | 'COD';
    status: 'PENDING' | 'SUCCESS' | 'FAILED';
    amount: number | string;
  };
  items: OrderItem[];
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveTokens(tokens: AuthTokens): void {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearTokens(): void {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isLoggedIn(): boolean {
  return Boolean(getAccessToken());
}

async function request<T>(
  path: string,
  options: RequestInit & {
    token?: string | null;
    retryOnUnauthorized?: boolean;
  } = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  const accessToken = options.token ?? getAccessToken();
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && options.retryOnUnauthorized !== false) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      return request<T>(path, {
        ...options,
        token: refreshedToken,
        retryOnUnauthorized: false,
      });
    }
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `API lỗi ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      clearTokens();
      return null;
    }

    const data = (await response.json()) as { accessToken: string };
    window.localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

export function register(input: {
  email: string;
  password: string;
}): Promise<AuthTokens> {
  return request<AuthTokens>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function login(input: {
  email: string;
  password: string;
}): Promise<AuthTokens> {
  return request<AuthTokens>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getCart(token: string): Promise<CartResponse> {
  return request<CartResponse>('/cart', { token });
}

export function addCartItem(input: {
  productId: string;
  quantity: number;
  token: string;
}): Promise<CartResponse> {
  return request<CartResponse>('/cart/add', {
    method: 'POST',
    token: input.token,
    body: JSON.stringify({
      productId: input.productId,
      quantity: input.quantity,
    }),
  });
}

export function removeCartItem(input: {
  productId: string;
  token: string;
}): Promise<CartResponse> {
  return request<CartResponse>(`/cart/item/${input.productId}`, {
    method: 'DELETE',
    token: input.token,
  });
}

export function checkout(input: {
  token: string;
  addressSnapshot: Record<string, unknown>;
  paymentMethod: 'VNPAY' | 'MOMO' | 'COD';
  voucherCode?: string;
}): Promise<OrderResponse[]> {
  return request<OrderResponse[]>('/orders/checkout', {
    method: 'POST',
    token: input.token,
    body: JSON.stringify({
      addressSnapshot: input.addressSnapshot,
      paymentMethod: input.paymentMethod,
      voucherCode: input.voucherCode || undefined,
    }),
  });
}

export function getOrders(token: string): Promise<OrderResponse[]> {
  return request<OrderResponse[]>('/orders', { token });
}

export function getShopProducts(shopId: string): Promise<{
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  return request(`/products/shop/${shopId}`);
}

export function createProduct(input: ProductWriteInput): Promise<Product> {
  return request<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateProduct(input: {
  id: string;
  data: ProductWriteInput;
}): Promise<Product> {
  return request<Product>(`/products/${input.id}`, {
    method: 'PATCH',
    body: JSON.stringify(input.data),
  });
}

export function deleteProduct(id: string): Promise<void> {
  return request<void>(`/products/${id}`, {
    method: 'DELETE',
  });
}

export function getSellerOrders(): Promise<OrderResponse[]> {
  return request<OrderResponse[]>('/seller/orders');
}

export function updateOrderStatus(input: {
  orderId: string;
  status: OrderResponse['status'];
}): Promise<OrderResponse> {
  return request<OrderResponse>(`/orders/${input.orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: input.status }),
  });
}
