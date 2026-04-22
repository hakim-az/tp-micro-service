import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { PaymentMethod } from '../../domain/payment-method.vo';

export class ProcessPaymentDto {
  @ApiProperty({ example: 'uuid-order' })
  @IsString()
  orderId!: string;

  @ApiProperty({ enum: ['CARD', 'PAYPAL', 'BANK_TRANSFER'] })
  @IsIn(['CARD', 'PAYPAL', 'BANK_TRANSFER'])
  method!: PaymentMethod;
}
