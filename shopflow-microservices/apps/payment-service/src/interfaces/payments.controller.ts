import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, CurrentUserPayload, JwtAuthGuard } from '@shopflow/shared-auth';
import { ProcessPaymentUseCase } from '../application/process-payment.use-case';
import { ProcessPaymentDto } from './dto/process-payment.dto';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/payments')
export class PaymentsController {
  constructor(private readonly uc: ProcessPaymentUseCase) {}

  @Post()
  @ApiOperation({ summary: 'Process a simulated payment' })
  async process(@Body() dto: ProcessPaymentDto, @CurrentUser() u: CurrentUserPayload) {
    return this.uc.execute({ orderId: dto.orderId, method: dto.method, userId: u.userId });
  }
}
