import {
  PrismaClient,
  ProductStatus,
  ShopStatus,
  UserRole,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const products = [
  {
    name: 'Áo thun cotton Shoppi',
    slug: 'ao-thun-cotton-shoppi',
    description: 'Áo thun cotton mềm, form unisex.',
    price: 249_000,
    stock: 100,
    shopSlug: 'shoppi-fashion',
    categorySlug: 'thoi-trang',
  },
  {
    name: 'Áo khoác chống nắng',
    slug: 'ao-khoac-chong-nang',
    description: 'Áo khoác nhẹ với khả năng chống tia UV.',
    price: 399_000,
    stock: 60,
    shopSlug: 'shoppi-fashion',
    categorySlug: 'thoi-trang',
  },
  {
    name: 'Tai nghe Bluetooth AirBeat',
    slug: 'tai-nghe-bluetooth-airbeat',
    description: 'Tai nghe không dây, pin 24 giờ.',
    price: 790_000,
    stock: 40,
    shopSlug: 'shoppi-tech',
    categorySlug: 'dien-tu',
  },
  {
    name: 'Bàn phím cơ Mini 75',
    slug: 'ban-phim-co-mini-75',
    description: 'Bàn phím cơ layout 75%, kết nối đa thiết bị.',
    price: 1_290_000,
    stock: 25,
    shopSlug: 'shoppi-tech',
    categorySlug: 'dien-tu',
  },
  {
    name: 'Sạc nhanh GaN 65W',
    slug: 'sac-nhanh-gan-65w',
    description: 'Củ sạc GaN nhỏ gọn với hai cổng USB-C.',
    price: 590_000,
    stock: 75,
    shopSlug: 'shoppi-tech',
    categorySlug: 'dien-tu',
  },
] as const;

async function main() {
  const adminPasswordHash = await bcrypt.hash('ShoppiAdmin@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@shoppi.local' },
    update: {
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
    create: {
      email: 'admin@shoppi.local',
      phone: '0900000000',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
      avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=Shoppi Admin',
    },
  });

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: 'thoi-trang' },
      update: { name: 'Thời trang' },
      create: { name: 'Thời trang', slug: 'thoi-trang' },
    }),
    prisma.category.upsert({
      where: { slug: 'dien-tu' },
      update: { name: 'Điện tử' },
      create: { name: 'Điện tử', slug: 'dien-tu' },
    }),
  ]);

  const categoryBySlug = new Map(
    categories.map((category) => [category.slug, category]),
  );

  const shops = await Promise.all([
    prisma.shop.upsert({
      where: { slug: 'shoppi-fashion' },
      update: {
        ownerId: admin.id,
        name: 'Shoppi Fashion',
        status: ShopStatus.ACTIVE,
      },
      create: {
        ownerId: admin.id,
        name: 'Shoppi Fashion',
        slug: 'shoppi-fashion',
        description: 'Thời trang cơ bản cho mọi ngày.',
        rating: 4.8,
        status: ShopStatus.ACTIVE,
      },
    }),
    prisma.shop.upsert({
      where: { slug: 'shoppi-tech' },
      update: {
        ownerId: admin.id,
        name: 'Shoppi Tech',
        status: ShopStatus.ACTIVE,
      },
      create: {
        ownerId: admin.id,
        name: 'Shoppi Tech',
        slug: 'shoppi-tech',
        description: 'Phụ kiện công nghệ thiết thực.',
        rating: 4.7,
        status: ShopStatus.ACTIVE,
      },
    }),
  ]);

  const shopBySlug = new Map(shops.map((shop) => [shop.slug, shop]));

  await Promise.all(
    products.map((product) => {
      const shop = shopBySlug.get(product.shopSlug);
      const category = categoryBySlug.get(product.categorySlug);

      if (!shop || !category) {
        throw new Error(`Missing seed relation for product ${product.slug}`);
      }

      return prisma.product.upsert({
        where: { slug: product.slug },
        update: {
          shopId: shop.id,
          categoryId: category.id,
          name: product.name,
          description: product.description,
          price: product.price,
          stock: product.stock,
          status: ProductStatus.ACTIVE,
        },
        create: {
          shopId: shop.id,
          categoryId: category.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          stock: product.stock,
          status: ProductStatus.ACTIVE,
        },
      });
    }),
  );

  console.info('Seeded 1 admin, 2 categories, 2 shops, and 5 products.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
