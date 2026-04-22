import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload } from '../../../shared/auth/current-user.decorator';
import { JwtAuthGuard } from '../../../shared/auth/jwt-auth.guard';
import { ProcessPaymentUseCase } from '../application/process-payment.use-case';
import { ProcessPaymentDto } from './dto/process-payment.dto';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/payments')
export class PaymentsController {
  constructor(private readonly processPayment: ProcessPaymentUseCase) {}

  @Post()
  @ApiOperation({ summary: 'Process a simulated payment for an order' })
  async processEndpoint(@Body() dto: ProcessPaymentDto, @CurrentUser() user: CurrentUserPayload) {
    return this.processPayment.execute({
      orderId: dto.orderId,
      method: dto.method,
      userId: user.userId,
    });
  }
}
