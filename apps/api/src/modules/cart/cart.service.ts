import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductStatus, ShopStatus, UserRole } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../../redis/redis.service';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import type { AddCartItemDto } from './dto/add-cart-item.dto';
import type { Cart } from './interfaces/cart.interface';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async add(input: AddCartItemDto, user: AuthUser) {
    this.assertBuyer(user);
    const product = await this.prisma.product.findFirst({
      where: {
        id: input.productId,
        status: ProductStatus.ACTIVE,
        shop: { status: ShopStatus.ACTIVE },
      },
      select: {
        id: true,
        stock: true,
      },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const cart = await this.redis.updateJson<Cart>(
      this.cartKey(user.id),
      (current) => {
        const existingQuantity =
          current?.items.find((item) => item.productId === input.productId)
            ?.quantity ?? 0;
        const quantity = existingQuantity + input.quantity;
        if (quantity > product.stock) {
          throw new BadRequestException('Requested quantity exceeds stock');
        }

        const items =
          current?.items.filter((item) => item.productId !== input.productId) ??
          [];
        items.push({ productId: input.productId, quantity });
        return {
          items,
          updatedAt: new Date().toISOString(),
        };
      },
    );
    return this.hydrateCart(cart);
  }

  async remove(productId: string, user: AuthUser) {
    this.assertBuyer(user);
    const cart = await this.redis.updateJson<Cart>(
      this.cartKey(user.id),
      (current) => {
        if (!current) {
          return null;
        }
        const items = current.items.filter(
          (item) => item.productId !== productId,
        );
        return items.length === 0
          ? null
          : { items, updatedAt: new Date().toISOString() };
      },
    );
    return this.hydrateCart(cart);
  }

  async get(user: AuthUser) {
    this.assertBuyer(user);
    const value = await this.redis.get(this.cartKey(user.id));
    return this.hydrateCart(value ? (JSON.parse(value) as Cart) : null);
  }

  cartKey(userId: string): string {
    return `cart:${userId}`;
  }

  private async hydrateCart(cart: Cart | null) {
    if (!cart?.items.length) {
      return { items: [], totalAmount: 0 };
    }

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: cart.items.map((item) => item.productId) },
        status: ProductStatus.ACTIVE,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        stock: true,
        shopId: true,
        images: {
          orderBy: { order: 'asc' },
          take: 1,
          select: { url: true },
        },
      },
    });
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const items = cart.items.flatMap((item) => {
      const product = productById.get(item.productId);
      return product
        ? [
            {
              ...item,
              product,
              subtotal: Number(product.price) * item.quantity,
            },
          ]
        : [];
    });

    return {
      items,
      totalAmount: items.reduce((total, item) => total + item.subtotal, 0),
      updatedAt: cart.updatedAt,
    };
  }

  private assertBuyer(user: AuthUser): void {
    if (user.role !== UserRole.BUYER) {
      throw new ForbiddenException('Buyer role is required');
    }
  }
}
