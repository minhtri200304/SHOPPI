import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductStatus, ShopStatus, UserRole } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../../redis/redis.service';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import type { CreateProductDto } from './dto/create-product.dto';
import {
  type ListProductsQueryDto,
  ProductSort,
} from './dto/list-products-query.dto';
import type { UpdateProductDto } from './dto/update-product.dto';

const PRODUCT_LIST_CACHE_PREFIX = 'products:list:';
const PRODUCT_LIST_CACHE_TTL_SECONDS = 60;

const productListInclude = {
  images: {
    orderBy: { order: Prisma.SortOrder.asc },
  },
  shop: {
    select: {
      id: true,
      name: true,
      slug: true,
      rating: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductInclude;

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async findAll(query: ListProductsQueryDto) {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException('minPrice cannot be greater than maxPrice');
    }

    const cacheKey = this.buildListCacheKey(query);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as unknown;
    }

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.ACTIVE,
      category: query.category
        ? this.getCategoryFilter(query.category)
        : undefined,
      price:
        query.minPrice !== undefined || query.maxPrice !== undefined
          ? {
              gte: query.minPrice,
              lte: query.maxPrice,
            }
          : undefined,
    };
    const skip = (query.page - 1) * query.limit;
    const orderBy = this.getOrderBy(query.sort);

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: productListInclude,
        orderBy,
        skip,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    const result = {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };

    await this.redis.set(
      cacheKey,
      JSON.stringify(result),
      PRODUCT_LIST_CACHE_TTL_SECONDS,
    );
    return result;
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        slug,
        status: ProductStatus.ACTIVE,
      },
      include: {
        images: {
          orderBy: { order: Prisma.SortOrder.asc },
        },
        category: true,
        shop: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            rating: true,
            status: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async findByShop(shopId: string, query: ListProductsQueryDto) {
    const shop = await this.prisma.shop.findUnique({
      where: { id: shopId },
      select: { id: true, status: true },
    });
    if (!shop || shop.status !== ShopStatus.ACTIVE) {
      throw new NotFoundException('Shop not found');
    }

    const where: Prisma.ProductWhereInput = {
      shopId,
      status: ProductStatus.ACTIVE,
      category: query.category
        ? this.getCategoryFilter(query.category)
        : undefined,
      price:
        query.minPrice !== undefined || query.maxPrice !== undefined
          ? {
              gte: query.minPrice,
              lte: query.maxPrice,
            }
          : undefined,
    };
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: productListInclude,
        orderBy: this.getOrderBy(query.sort),
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async create(input: CreateProductDto, user: AuthUser) {
    this.assertSeller(user);
    await this.assertShopOwnership(input.shopId, user.id);

    try {
      const product = await this.prisma.product.create({
        data: {
          shopId: input.shopId,
          categoryId: input.categoryId,
          name: input.name,
          slug: input.slug,
          description: input.description,
          price: input.price,
          stock: input.stock,
          status: input.status ?? ProductStatus.ACTIVE,
          images: input.images
            ? {
                create: input.images.map((url, order) => ({ url, order })),
              }
            : undefined,
        },
        include: productListInclude,
      });
      await this.invalidateListCache();
      return product;
    } catch (error: unknown) {
      this.handlePrismaWriteError(error);
    }
  }

  async update(id: string, input: UpdateProductDto, user: AuthUser) {
    this.assertSeller(user);
    await this.assertProductOwnership(id, user.id);

    try {
      const product = await this.prisma.$transaction(async (transaction) => {
        if (input.images !== undefined) {
          await transaction.productImage.deleteMany({
            where: { productId: id },
          });
        }

        return transaction.product.update({
          where: { id },
          data: {
            categoryId: input.categoryId,
            name: input.name,
            slug: input.slug,
            description: input.description,
            price: input.price,
            stock: input.stock,
            version: input.stock !== undefined ? { increment: 1 } : undefined,
            status: input.status,
            images:
              input.images !== undefined
                ? {
                    create: input.images.map((url, order) => ({ url, order })),
                  }
                : undefined,
          },
          include: productListInclude,
        });
      });
      await this.invalidateListCache();
      return product;
    } catch (error: unknown) {
      this.handlePrismaWriteError(error);
    }
  }

  async softDelete(id: string, user: AuthUser): Promise<void> {
    this.assertSeller(user);
    await this.assertProductOwnership(id, user.id);
    await this.prisma.product.update({
      where: { id },
      data: { status: ProductStatus.DELETED },
    });
    await this.invalidateListCache();
  }

  private assertSeller(user: AuthUser): void {
    if (user.role !== UserRole.SELLER) {
      throw new ForbiddenException('Seller role is required');
    }
  }

  private async assertShopOwnership(
    shopId: string,
    userId: string,
  ): Promise<void> {
    const shop = await this.prisma.shop.findFirst({
      where: {
        id: shopId,
        ownerId: userId,
        status: ShopStatus.ACTIVE,
      },
      select: { id: true },
    });
    if (!shop) {
      throw new ForbiddenException('You do not own this active shop');
    }
  }

  private async assertProductOwnership(
    productId: string,
    userId: string,
  ): Promise<void> {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        status: { not: ProductStatus.DELETED },
        shop: { ownerId: userId },
      },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
  }

  private getOrderBy(
    sort: ProductSort,
  ): Prisma.ProductOrderByWithRelationInput {
    switch (sort) {
      case ProductSort.PRICE_ASC:
        return { price: Prisma.SortOrder.asc };
      case ProductSort.PRICE_DESC:
        return { price: Prisma.SortOrder.desc };
      case ProductSort.BESTSELLER:
        return { orderItems: { _count: Prisma.SortOrder.desc } };
      case ProductSort.NEWEST:
      default:
        return { createdAt: Prisma.SortOrder.desc };
    }
  }

  private buildListCacheKey(query: ListProductsQueryDto): string {
    const params = new URLSearchParams({
      category: query.category ?? '',
      minPrice: query.minPrice?.toString() ?? '',
      maxPrice: query.maxPrice?.toString() ?? '',
      sort: query.sort,
      page: query.page.toString(),
      limit: query.limit.toString(),
    });
    return `${PRODUCT_LIST_CACHE_PREFIX}${params.toString()}`;
  }

  private getCategoryFilter(category: string): Prisma.CategoryWhereInput {
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidPattern.test(category) ? { id: category } : { slug: category };
  }

  private invalidateListCache(): Promise<void> {
    return this.redis.deleteByPattern(`${PRODUCT_LIST_CACHE_PREFIX}*`);
  }

  private handlePrismaWriteError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Product slug already exists');
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      throw new BadRequestException('Invalid category or shop');
    }
    throw error;
  }
}
