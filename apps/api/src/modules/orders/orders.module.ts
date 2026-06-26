import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { CartModule } from '../cart/cart.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { SellerOrdersController } from './seller-orders.controller';

@Module({
  imports: [AuthModule, CartModule],
  controllers: [OrdersController, SellerOrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
