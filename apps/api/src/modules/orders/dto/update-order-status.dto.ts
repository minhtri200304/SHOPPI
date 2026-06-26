import { OrderStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsIn([
    OrderStatus.CONFIRMED,
    OrderStatus.SHIPPING,
    OrderStatus.DELIVERED,
    OrderStatus.CANCELLED,
  ])
  status!: OrderStatus;
}
