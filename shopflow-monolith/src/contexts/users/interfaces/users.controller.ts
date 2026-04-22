import { Controller, ForbiddenException, Get, Inject, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../../shared/auth/current-user.decorator';
import { JwtAuthGuard } from '../../../shared/auth/jwt-auth.guard';
import { ORDER_REPOSITORY, OrderRepository } from '../../ordering/domain/order.repository';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/users')
export class UsersController {
  constructor(@Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository) {}

  @Get(':id/orders')
  @ApiOperation({ summary: "Get a user's order history (self or admin)" })
  async listOrders(@Param('id') id: string, @CurrentUser() current: CurrentUserPayload) {
    if (current.userId !== id && current.role !== 'ADMIN') {
      throw new ForbiddenException('Cannot read other user orders');
    }
    const orders = await this.orders.findByUserId(id);
    return orders.map((o) => ({
      id: o.id,
      status: o.status,
      totalAmount: o.totalAmount().amount,
      currency: o.totalAmount().currency,
      placedAt: o.placedAt,
      lines: o.lines.map((l) => ({
        productId: l.productId,
        productName: l.productName,
        unitPrice: l.unitPrice.amount,
        quantity: l.quantity,
      })),
    }));
  }
}
