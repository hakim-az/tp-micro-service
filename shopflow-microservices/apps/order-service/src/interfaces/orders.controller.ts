import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload, JwtAuthGuard } from '@shopflow/shared-auth';
import { GetOrderUseCase } from '../application/get-order.use-case';
import { PlaceOrderUseCase } from '../application/place-order.use-case';
import { PlaceOrderDto } from './dto/place-order.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/orders')
export class OrdersController {
  constructor(
    private readonly place: PlaceOrderUseCase,
    private readonly get: GetOrderUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Place an order' })
  async placeEndpoint(@Body() dto: PlaceOrderDto, @CurrentUser() u: CurrentUserPayload) {
    return this.place.execute({ userId: u.userId, lines: dto.lines, shippingAddress: dto.shippingAddress });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order (owner or admin)' })
  async getEndpoint(@Param('id') id: string, @CurrentUser() u: CurrentUserPayload) {
    return this.get.execute(id, u.userId, u.role);
  }
}

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/users')
export class UsersOrdersController {
  constructor(private readonly get: GetOrderUseCase) {}

  @Get(':id/orders')
  @ApiOperation({ summary: "Get a user's order history (self or admin)" })
  async history(@Param('id') id: string, @CurrentUser() u: CurrentUserPayload) {
    if (u.userId !== id && u.role !== 'ADMIN') throw new ForbiddenException();
    return this.get.byUser(id);
  }
}

/**
 * Internal endpoint exposed to the payment-service to fetch the order
 * amount and ownership before processing.
 */
@ApiTags('internal')
@Controller('internal/orders')
export class InternalOrdersController {
  constructor(private readonly get: GetOrderUseCase) {}

  @Get(':id')
  async internalGet(@Param('id') id: string) {
    try {
      return await this.get.execute(id, '<internal>', 'ADMIN');
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw e;
    }
  }
}
