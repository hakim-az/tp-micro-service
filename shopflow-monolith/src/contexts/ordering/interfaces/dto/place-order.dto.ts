import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsString, Min, ValidateNested } from 'class-validator';

export class PlaceOrderLineDto {
  @ApiProperty({ example: 'uuid-product' })
  @IsString()
  productId!: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class ShippingAddressDto {
  @ApiProperty({ example: '1 rue de Rivoli' })
  @IsString()
  street!: string;

  @ApiProperty({ example: 'Paris' })
  @IsString()
  city!: string;

  @ApiProperty({ example: '75001' })
  @IsString()
  zipCode!: string;

  @ApiProperty({ example: 'FR' })
  @IsString()
  country!: string;
}

export class PlaceOrderDto {
  @ApiProperty({ type: [PlaceOrderLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PlaceOrderLineDto)
  lines!: PlaceOrderLineDto[];

  @ApiProperty({ type: ShippingAddressDto })
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;
}
