import { Controller, Get, UseGuards } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtGuard } from '../auth/guards/jwt.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { OrdersService } from './orders.service';

@Controller('seller/orders')
@UseGuards(JwtGuard)
export class SellerOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findSellerOrders(@CurrentUser() user: AuthUser) {
    return this.ordersService.findSellerOrders(user);
  }
}
