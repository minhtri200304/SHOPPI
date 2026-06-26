import { Baby, Headphones, Home, Laptop, Shirt, Sparkles } from 'lucide-react';

import type { Product, ProductResponse } from '@/lib/types';

export const categories = [
  {
    name: 'Điện tử',
    slug: 'dien-tu',
    icon: Laptop,
    children: ['Điện thoại', 'Máy tính', 'Phụ kiện'],
  },
  {
    name: 'Thời trang',
    slug: 'thoi-trang',
    icon: Shirt,
    children: ['Thời trang nam', 'Thời trang nữ', 'Giày dép'],
  },
  {
    name: 'Nhà cửa',
    slug: 'nha-cua',
    icon: Home,
    children: ['Nội thất', 'Nhà bếp', 'Trang trí'],
  },
  {
    name: 'Làm đẹp',
    slug: 'lam-dep',
    icon: Sparkles,
    children: ['Chăm sóc da', 'Trang điểm', 'Nước hoa'],
  },
  {
    name: 'Mẹ và bé',
    slug: 'me-va-be',
    icon: Baby,
    children: ['Đồ dùng cho bé', 'Đồ chơi', 'Sữa & dinh dưỡng'],
  },
  {
    name: 'Âm thanh',
    slug: 'am-thanh',
    icon: Headphones,
    children: ['Tai nghe', 'Loa', 'Micro'],
  },
] as const;

const fallbackProducts: Product[] = [
  {
    id: 'fallback-1',
    name: 'Tai nghe Bluetooth AirBeat chống ồn chủ động',
    slug: 'tai-nghe-bluetooth-airbeat',
    price: 790000,
    stock: 40,
    soldCount: 1250,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-1',
      name: 'Shoppi Tech',
      slug: 'shoppi-tech',
      rating: 4.9,
    },
    category: { id: 'cat-1', name: 'Điện tử', slug: 'dien-tu' },
  },
  {
    id: 'fallback-2',
    name: 'Bàn phím cơ Mini 75% kết nối đa thiết bị',
    slug: 'ban-phim-co-mini-75',
    price: 1290000,
    stock: 25,
    soldCount: 863,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-1',
      name: 'Shoppi Tech',
      slug: 'shoppi-tech',
      rating: 4.8,
    },
    category: { id: 'cat-1', name: 'Điện tử', slug: 'dien-tu' },
  },
  {
    id: 'fallback-3',
    name: 'Áo khoác chống nắng nhẹ thoáng khí',
    slug: 'ao-khoac-chong-nang',
    price: 399000,
    stock: 60,
    soldCount: 2310,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-2',
      name: 'Shoppi Fashion',
      slug: 'shoppi-fashion',
      rating: 4.7,
    },
    category: { id: 'cat-2', name: 'Thời trang', slug: 'thoi-trang' },
  },
  {
    id: 'fallback-4',
    name: 'Sạc nhanh GaN 65W hai cổng USB-C',
    slug: 'sac-nhanh-gan-65w',
    price: 590000,
    stock: 75,
    soldCount: 1742,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1609592424824-8a90d6c1f9c6?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-1',
      name: 'Shoppi Tech',
      slug: 'shoppi-tech',
      rating: 4.9,
    },
    category: { id: 'cat-1', name: 'Điện tử', slug: 'dien-tu' },
  },
  {
    id: 'fallback-5',
    name: 'Đồng hồ thông minh thể thao chống nước',
    slug: 'dong-ho-thong-minh-the-thao',
    price: 899000,
    stock: 34,
    soldCount: 986,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-3',
      name: 'Digital Life',
      slug: 'digital-life',
      rating: 4.8,
    },
    category: { id: 'cat-1', name: 'Điện tử', slug: 'dien-tu' },
  },
  {
    id: 'fallback-6',
    name: 'Giày chạy bộ đệm khí siêu nhẹ',
    slug: 'giay-chay-bo-dem-khi',
    price: 649000,
    stock: 42,
    soldCount: 1520,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-4',
      name: 'Move Store',
      slug: 'move-store',
      rating: 4.6,
    },
    category: { id: 'cat-2', name: 'Thời trang', slug: 'thoi-trang' },
  },
  {
    id: 'fallback-7',
    name: 'Máy ảnh mirrorless nhỏ gọn cho người mới',
    slug: 'may-anh-mirrorless-nho-gon',
    price: 8990000,
    stock: 8,
    soldCount: 312,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-5',
      name: 'Camera House',
      slug: 'camera-house',
      rating: 4.9,
    },
    category: { id: 'cat-1', name: 'Điện tử', slug: 'dien-tu' },
  },
  {
    id: 'fallback-8',
    name: 'Bộ chăm sóc da dịu nhẹ hằng ngày',
    slug: 'bo-cham-soc-da-diu-nhe',
    price: 459000,
    stock: 52,
    soldCount: 2015,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=85',
      },
    ],
    shop: {
      id: 'shop-6',
      name: 'Glow Beauty',
      slug: 'glow-beauty',
      rating: 4.8,
    },
    category: { id: 'cat-3', name: 'Làm đẹp', slug: 'lam-dep' },
  },
];

export function getFallbackProducts(
  page = 1,
  limit = 12,
  category?: string,
): ProductResponse {
  const filtered = category
    ? fallbackProducts.filter((product) => product.category.slug === category)
    : fallbackProducts;
  const source = filtered.length > 0 ? filtered : fallbackProducts;
  const start = (page - 1) * limit;
  const total = Math.max(source.length, 24);
  const items = Array.from({ length: total })
    .map((_, index) => source[index % source.length]!)
    .slice(start, start + limit)
    .map(
      (product, index): Product => ({
        ...product,
        id: `${product.id}-${page}-${index}`,
      }),
    );

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export function getFallbackProductBySlug(slug: string): Product | null {
  return (
    fallbackProducts.find((product) => product.slug === slug) ??
    fallbackProducts[0] ??
    null
  );
}
