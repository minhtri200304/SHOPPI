import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtGuard } from '../auth/guards/jwt.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';

@Controller('cart')
@UseGuards(JwtGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('add')
  add(@Body() input: AddCartItemDto, @CurrentUser() user: AuthUser) {
    return this.cartService.add(input, user);
  }

  @Delete('item/:productId')
  remove(
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.cartService.remove(productId, user);
  }

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.cartService.get(user);
  }
}
