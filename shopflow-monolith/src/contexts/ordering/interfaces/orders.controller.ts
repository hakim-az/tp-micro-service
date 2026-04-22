import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../../shared/auth/current-user.decorator';
import { JwtAuthGuard } from '../../../shared/auth/jwt-auth.guard';
import { GetOrderUseCase } from '../application/get-order.use-case';
import { PlaceOrderUseCase } from '../application/place-order.use-case';
import { PlaceOrderDto } from './dto/place-order.dto';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/orders')
export class OrdersController {
  constructor(
    private readonly placeOrder: PlaceOrderUseCase,
    private readonly getOrder: GetOrderUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Place an order' })
  async placeEndpoint(@Body() dto: PlaceOrderDto, @CurrentUser() user: CurrentUserPayload) {
    return this.placeOrder.execute({
      userId: user.userId,
      lines: dto.lines,
      shippingAddress: dto.shippingAddress,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an order by id (owner or admin)' })
  async getEndpoint(@Param('id') id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.getOrder.execute(id, user.userId, user.role);
  }
}
