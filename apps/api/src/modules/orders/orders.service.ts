import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  ShopStatus,
  UserRole,
  type Product,
} from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../../redis/redis.service';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { CartService } from '../cart/cart.service';
import type { Cart, CartItem } from '../cart/interfaces/cart.interface';
import type { CheckoutDto } from './dto/checkout.dto';
import type { UpdateOrderStatusDto } from './dto/update-order-status.dto';

const orderInclude = {
  shop: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  payment: true,
  items: {
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: {
            orderBy: { order: Prisma.SortOrder.asc },
            take: 1,
            select: { url: true },
          },
        },
      },
    },
  },
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cartService: CartService,
  ) {}

  async checkout(input: CheckoutDto, user: AuthUser) {
    this.assertBuyer(user);
    const cartKey = this.cartService.cartKey(user.id);
    const cart = await this.redis.takeJson<Cart>(cartKey);
    if (!cart?.items.length) {
      throw new BadRequestException('Cart is empty');
    }

    try {
      const products = await this.loadCheckoutProducts(cart.items);
      const productsByShop = this.groupByShop(cart.items, products);

      return await this.prisma.$transaction(
        async (transaction) => {
          const orders = [];

          const sortedShopGroups = [...productsByShop.entries()].sort(
            ([leftShopId], [rightShopId]) =>
              leftShopId.localeCompare(rightShopId),
          );

          for (const [shopId, items] of sortedShopGroups) {
            for (const item of [...items].sort((left, right) =>
              left.product.id.localeCompare(right.product.id),
            )) {
              const updated = await transaction.$executeRaw`
                UPDATE "Product"
                SET "stock" = "stock" - ${item.quantity},
                    "version" = "version" + 1,
                    "updatedAt" = CURRENT_TIMESTAMP
                WHERE "id" = ${item.product.id}::uuid
                  AND "version" = ${item.product.version}
                  AND "stock" >= ${item.quantity}
                  AND "status" = 'ACTIVE'::"ProductStatus"
              `;
              if (updated !== 1) {
                throw new ConflictException(
                  `Stock changed for product ${item.product.name}`,
                );
              }
            }

            const totalAmount = items.reduce(
              (total, item) =>
                total.plus(item.product.price.mul(item.quantity)),
              new Prisma.Decimal(0),
            );
            const order = await transaction.order.create({
              data: {
                buyerId: user.id,
                shopId,
                totalAmount,
                addressSnapshot: input.addressSnapshot as Prisma.InputJsonValue,
                voucherCode: input.voucherCode,
                items: {
                  create: items.map((item) => ({
                    productId: item.product.id,
                    quantity: item.quantity,
                    priceAtOrder: item.product.price,
                  })),
                },
                payment: {
                  create: {
                    method: input.paymentMethod,
                    status: PaymentStatus.PENDING,
                    amount: totalAmount,
                  },
                },
              },
              include: orderInclude,
            });
            orders.push(order);
          }

          return orders;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 5_000,
          timeout: 10_000,
        },
      );
    } catch (error: unknown) {
      await this.restoreCart(cartKey, cart);
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Checkout conflicted with another transaction. Please retry.',
        );
      }
      throw error;
    }
  }

  findBuyerOrders(user: AuthUser) {
    this.assertBuyer(user);
    return this.prisma.order.findMany({
      where: { buyerId: user.id },
      include: orderInclude,
      orderBy: { createdAt: Prisma.SortOrder.desc },
    });
  }

  findSellerOrders(user: AuthUser) {
    if (user.role !== UserRole.SELLER && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Seller or admin role is required');
    }
    return this.prisma.order.findMany({
      where:
        user.role === UserRole.ADMIN
          ? undefined
          : { shop: { ownerId: user.id } },
      include: orderInclude,
      orderBy: { createdAt: Prisma.SortOrder.desc },
    });
  }

  async updateStatus(
    orderId: string,
    input: UpdateOrderStatusDto,
    user: AuthUser,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        shop: {
          select: { ownerId: true },
        },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    this.assertStatusTransition(
      order.status,
      input.status,
      user,
      order.buyerId,
      order.shop.ownerId,
    );
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.order.updateMany({
        where: {
          id: order.id,
          status: order.status,
        },
        data: { status: input.status },
      });
      if (updated.count !== 1) {
        throw new ConflictException('Order status changed concurrently');
      }

      if (input.status === OrderStatus.CANCELLED) {
        await transaction.payment.updateMany({
          where: {
            orderId: order.id,
            status: PaymentStatus.PENDING,
          },
          data: { status: PaymentStatus.FAILED },
        });
        const items = await transaction.orderItem.findMany({
          where: { orderId: order.id },
          select: { productId: true, quantity: true },
          orderBy: { productId: Prisma.SortOrder.asc },
        });
        for (const item of items) {
          await transaction.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
              version: { increment: 1 },
            },
          });
        }
      }

      return transaction.order.findUniqueOrThrow({
        where: { id: order.id },
        include: orderInclude,
      });
    });
  }

  private async loadCheckoutProducts(items: CartItem[]) {
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: items.map((item) => item.productId) },
        status: ProductStatus.ACTIVE,
        shop: { status: ShopStatus.ACTIVE },
      },
      include: {
        shop: {
          select: { id: true },
        },
      },
    });
    if (products.length !== items.length) {
      throw new BadRequestException(
        'Cart contains unavailable or deleted products',
      );
    }
    return new Map(products.map((product) => [product.id, product]));
  }

  private groupByShop(
    cartItems: CartItem[],
    products: Map<string, Product & { shop: { id: string } }>,
  ) {
    const groups = new Map<
      string,
      Array<{ product: Product; quantity: number }>
    >();

    for (const item of cartItems) {
      const product = products.get(item.productId);
      if (!product) {
        throw new BadRequestException('Product is unavailable');
      }
      if (item.quantity > product.stock) {
        throw new ConflictException(
          `Insufficient stock for product ${product.name}`,
        );
      }
      const group = groups.get(product.shopId) ?? [];
      group.push({ product, quantity: item.quantity });
      groups.set(product.shopId, group);
    }
    return groups;
  }

  private assertStatusTransition(
    current: OrderStatus,
    next: OrderStatus,
    user: AuthUser,
    buyerId: string,
    sellerId: string,
  ): void {
    const isBuyer = user.role === UserRole.BUYER && user.id === buyerId;
    const isSeller = user.role === UserRole.SELLER && user.id === sellerId;
    const isAdmin = user.role === UserRole.ADMIN;

    const allowed =
      (current === OrderStatus.PENDING &&
        next === OrderStatus.CONFIRMED &&
        (isSeller || isAdmin)) ||
      (current === OrderStatus.PENDING &&
        next === OrderStatus.CANCELLED &&
        (isBuyer || isSeller || isAdmin)) ||
      (current === OrderStatus.CONFIRMED &&
        next === OrderStatus.SHIPPING &&
        (isSeller || isAdmin)) ||
      (current === OrderStatus.SHIPPING &&
        next === OrderStatus.DELIVERED &&
        (isBuyer || isAdmin));

    if (!allowed) {
      throw new ForbiddenException(
        `Transition ${current} -> ${next} is not allowed for this user`,
      );
    }
  }

  private async restoreCart(key: string, cart: Cart): Promise<void> {
    await this.redis.updateJson<Cart>(key, (current) => {
      const quantities = new Map<string, number>();
      for (const item of [...cart.items, ...(current?.items ?? [])]) {
        quantities.set(
          item.productId,
          (quantities.get(item.productId) ?? 0) + item.quantity,
        );
      }
      return {
        items: [...quantities].map(([productId, quantity]) => ({
          productId,
          quantity,
        })),
        updatedAt: new Date().toISOString(),
      };
    });
  }

  private assertBuyer(user: AuthUser): void {
    if (user.role !== UserRole.BUYER) {
      throw new ForbiddenException('Buyer role is required');
    }
  }
}
