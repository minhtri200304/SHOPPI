import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import {
  PrismaClient,
  ProductStatus,
  UserRole,
  type Category,
  type Shop,
  type User,
} from '@prisma/client';
import request from 'supertest';

import { PrismaService } from '../src/database/prisma.service';
import { JwtGuard } from '../src/modules/auth/guards/jwt.guard';
import { ProductsController } from '../src/modules/products/products.controller';
import { ProductsService } from '../src/modules/products/products.service';
import { RedisService } from '../src/redis/redis.service';

const ACCESS_SECRET = 'integration-access-secret-at-least-32-characters';
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error(
    'TEST_DATABASE_URL is required to run ProductModule integration tests',
  );
}

process.env.DATABASE_URL = testDatabaseUrl;

class InMemoryRedis {
  readonly values = new Map<string, string>();
  readonly ttlByKey = new Map<string, number>();

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.values.get(key) ?? null);
  }

  set(key: string, value: string, ttlSeconds: number): Promise<void> {
    this.values.set(key, value);
    this.ttlByKey.set(key, ttlSeconds);
    return Promise.resolve();
  }

  deleteByPattern(pattern: string): Promise<void> {
    const prefix = pattern.replace(/\*$/, '');
    for (const key of this.values.keys()) {
      if (key.startsWith(prefix)) {
        this.values.delete(key);
        this.ttlByKey.delete(key);
      }
    }
    return Promise.resolve();
  }
}

describe('ProductModule integration', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let jwtService: JwtService;
  let redis: InMemoryRedis;
  let seller: User;
  let otherSeller: User;
  let shop: Shop;
  let category: Category;

  beforeAll(async () => {
    execFileSync(
      process.execPath,
      [
        require.resolve('prisma/build/index.js'),
        'migrate',
        'deploy',
        '--schema',
        join(__dirname, '../prisma/schema.prisma'),
      ],
      {
        env: {
          ...process.env,
          DATABASE_URL: testDatabaseUrl,
        },
        stdio: 'inherit',
      },
    );

    prisma = new PrismaClient({
      datasourceUrl: testDatabaseUrl,
    });
    await prisma.$connect();
    redis = new InMemoryRedis();

    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({})],
      controllers: [ProductsController],
      providers: [
        ProductsService,
        JwtGuard,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        {
          provide: RedisService,
          useValue: redis,
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) => {
              if (key === 'JWT_ACCESS_SECRET') {
                return ACCESS_SECRET;
              }
              throw new Error(`Unexpected config key: ${key}`);
            },
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    jwtService = moduleRef.get(JwtService);
  });

  beforeEach(async () => {
    redis.values.clear();
    redis.ttlByKey.clear();
    await prisma.review.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.productImage.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.shop.deleteMany();
    await prisma.user.deleteMany();

    [seller, otherSeller] = await Promise.all([
      prisma.user.create({
        data: {
          email: 'seller@shoppi.test',
          role: UserRole.SELLER,
        },
      }),
      prisma.user.create({
        data: {
          email: 'other-seller@shoppi.test',
          role: UserRole.SELLER,
        },
      }),
    ]);
    category = await prisma.category.create({
      data: {
        name: 'Điện tử',
        slug: 'dien-tu-test',
      },
    });
    [shop] = await Promise.all([
      prisma.shop.create({
        data: {
          ownerId: seller.id,
          name: 'Seller Shop',
          slug: 'seller-shop-test',
        },
      }),
      prisma.shop.create({
        data: {
          ownerId: otherSeller.id,
          name: 'Other Shop',
          slug: 'other-shop-test',
        },
      }),
    ]);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  it('filters, sorts, paginates, caches, and excludes deleted products', async () => {
    await prisma.product.createMany({
      data: [
        {
          shopId: shop.id,
          categoryId: category.id,
          name: 'Product A',
          slug: 'product-a-test',
          price: 100,
          stock: 10,
          status: ProductStatus.ACTIVE,
        },
        {
          shopId: shop.id,
          categoryId: category.id,
          name: 'Product B',
          slug: 'product-b-test',
          price: 200,
          stock: 10,
          status: ProductStatus.ACTIVE,
        },
        {
          shopId: shop.id,
          categoryId: category.id,
          name: 'Deleted Product',
          slug: 'deleted-product-test',
          price: 150,
          stock: 10,
          status: ProductStatus.DELETED,
        },
      ],
    });

    const response = await request(app.getHttpServer())
      .get('/api/products')
      .query({
        category: category.slug,
        minPrice: 90,
        maxPrice: 210,
        sort: 'price_desc',
        page: 1,
        limit: 10,
      })
      .expect(200);

    expect(response.body.items).toHaveLength(2);
    expect(
      response.body.items.map((item: { slug: string }) => item.slug),
    ).toEqual(['product-b-test', 'product-a-test']);
    expect(response.body.pagination.total).toBe(2);
    expect([...redis.values.keys()]).toEqual([
      expect.stringMatching(/^products:list:/),
    ]);
    expect([...redis.ttlByKey.values()]).toEqual([60]);
  });

  it('creates a product with image URLs for the owning seller', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${accessTokenFor(seller)}`)
      .send({
        shopId: shop.id,
        categoryId: category.id,
        name: 'New Product',
        slug: 'new-product-test',
        description: 'Created in integration test',
        price: 499000,
        stock: 20,
        images: [
          'https://cdn.shoppi.test/products/new-1.jpg',
          'https://cdn.shoppi.test/products/new-2.jpg',
        ],
      })
      .expect(201);

    expect(response.body.images).toHaveLength(2);
    expect(response.body.images[0].order).toBe(0);
    await expect(
      prisma.product.findUniqueOrThrow({
        where: { slug: 'new-product-test' },
        include: { images: true },
      }),
    ).resolves.toMatchObject({
      shopId: shop.id,
      images: expect.arrayContaining([
        expect.objectContaining({
          url: 'https://cdn.shoppi.test/products/new-1.jpg',
        }),
      ]),
    });
  });

  it('returns product details with ordered images and shop information', async () => {
    await prisma.product.create({
      data: {
        shopId: shop.id,
        categoryId: category.id,
        name: 'Detailed Product',
        slug: 'detailed-product-test',
        price: 299000,
        stock: 5,
        images: {
          create: [
            {
              url: 'https://cdn.shoppi.test/products/detail-2.jpg',
              order: 1,
            },
            {
              url: 'https://cdn.shoppi.test/products/detail-1.jpg',
              order: 0,
            },
          ],
        },
      },
    });

    const response = await request(app.getHttpServer())
      .get('/api/products/detailed-product-test')
      .expect(200);

    expect(response.body.shop).toMatchObject({
      id: shop.id,
      name: shop.name,
    });
    expect(
      response.body.images.map((image: { order: number }) => image.order),
    ).toEqual([0, 1]);
  });

  it('enforces ownership on update and soft deletes for the owner', async () => {
    const product = await prisma.product.create({
      data: {
        shopId: shop.id,
        categoryId: category.id,
        name: 'Owned Product',
        slug: 'owned-product-test',
        price: 199000,
        stock: 12,
      },
    });

    await request(app.getHttpServer())
      .patch(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${accessTokenFor(otherSeller)}`)
      .send({ price: 249000 })
      .expect(404);

    await request(app.getHttpServer()).get('/api/products').expect(200);
    expect(redis.values.size).toBeGreaterThan(0);

    const updateResponse = await request(app.getHttpServer())
      .patch(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${accessTokenFor(seller)}`)
      .send({
        price: 249000,
        images: ['https://cdn.shoppi.test/products/owned-updated.jpg'],
      })
      .expect(200);

    expect(Number(updateResponse.body.price)).toBe(249000);
    expect(updateResponse.body.images).toHaveLength(1);
    expect(redis.values.size).toBe(0);

    await request(app.getHttpServer()).get('/api/products').expect(200);
    expect(redis.values.size).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .delete(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${accessTokenFor(seller)}`)
      .expect(204);

    expect(redis.values.size).toBe(0);
    await expect(
      prisma.product.findUniqueOrThrow({ where: { id: product.id } }),
    ).resolves.toMatchObject({
      status: ProductStatus.DELETED,
    });
    await request(app.getHttpServer())
      .get('/api/products/owned-product-test')
      .expect(404);
  });

  function accessTokenFor(user: User): string {
    return jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
      },
      {
        secret: ACCESS_SECRET,
        expiresIn: '15m',
      },
    );
  }
});
