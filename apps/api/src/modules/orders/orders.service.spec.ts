import { ForbiddenException } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  UserRole,
  type Order,
} from '@prisma/client';

import type { PrismaService } from '../../database/prisma.service';
import type { RedisService } from '../../redis/redis.service';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import type { CartService } from '../cart/cart.service';
import { OrdersService } from './orders.service';

const buyer: AuthUser = {
  id: '17381613-9d22-4c36-b94e-ffae99a58621',
  email: 'buyer@shoppi.test',
  role: UserRole.BUYER,
};
const seller: AuthUser = {
  id: 'b44c1fef-ae6d-4f64-b350-c3bbf2bf807d',
  email: 'seller@shoppi.test',
  role: UserRole.SELLER,
};

const baseOrder: Order = {
  id: '7d591544-9b7b-4fc4-8a69-57cb0f0ebead',
  buyerId: buyer.id,
  shopId: '7620e6c3-1732-448f-a9ca-5304838d1117',
  status: OrderStatus.PENDING,
  totalAmount: { toString: () => '100' } as Order['totalAmount'],
  addressSnapshot: {},
  voucherCode: null,
  createdAt: new Date('2026-06-25T00:00:00.000Z'),
  updatedAt: new Date('2026-06-25T00:00:00.000Z'),
};

describe('OrdersService status state machine', () => {
  const transaction = {
    order: {
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    orderItem: {
      findMany: jest.fn(),
    },
    product: {
      update: jest.fn(),
    },
    payment: {
      updateMany: jest.fn(),
    },
  };
  const prisma = {
    order: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(
      (callback: (client: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
  };
  const service = new OrdersService(
    prisma as unknown as PrismaService,
    {} as RedisService,
    {} as CartService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    transaction.order.updateMany.mockResolvedValue({ count: 1 });
    transaction.order.findUniqueOrThrow.mockResolvedValue(baseOrder);
    transaction.orderItem.findMany.mockResolvedValue([]);
    transaction.product.update.mockResolvedValue({});
    transaction.payment.updateMany.mockResolvedValue({ count: 1 });
  });

  it('allows the shop owner to confirm a pending order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      ...baseOrder,
      shop: { ownerId: seller.id },
    });

    await service.updateStatus(
      baseOrder.id,
      { status: OrderStatus.CONFIRMED },
      seller,
    );

    expect(transaction.order.updateMany).toHaveBeenCalledWith({
      where: {
        id: baseOrder.id,
        status: OrderStatus.PENDING,
      },
      data: { status: OrderStatus.CONFIRMED },
    });
  });

  it('allows the buyer to cancel a pending order and restores stock', async () => {
    prisma.order.findUnique.mockResolvedValue({
      ...baseOrder,
      shop: { ownerId: seller.id },
    });
    transaction.orderItem.findMany.mockResolvedValue([
      {
        productId: '92125260-8956-42ea-830a-f60d551f3222',
        quantity: 2,
      },
    ]);

    await service.updateStatus(
      baseOrder.id,
      { status: OrderStatus.CANCELLED },
      buyer,
    );

    expect(transaction.product.update).toHaveBeenCalledWith({
      where: { id: '92125260-8956-42ea-830a-f60d551f3222' },
      data: {
        stock: { increment: 2 },
        version: { increment: 1 },
      },
    });
    expect(transaction.payment.updateMany).toHaveBeenCalledWith({
      where: {
        orderId: baseOrder.id,
        status: PaymentStatus.PENDING,
      },
      data: { status: PaymentStatus.FAILED },
    });
  });

  it('does not allow the buyer to confirm an order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      ...baseOrder,
      shop: { ownerId: seller.id },
    });

    await expect(
      service.updateStatus(
        baseOrder.id,
        { status: OrderStatus.CONFIRMED },
        buyer,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not allow the seller to mark a shipping order as delivered', async () => {
    prisma.order.findUnique.mockResolvedValue({
      ...baseOrder,
      status: OrderStatus.SHIPPING,
      shop: { ownerId: seller.id },
    });

    await expect(
      service.updateStatus(
        baseOrder.id,
        { status: OrderStatus.DELIVERED },
        seller,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
