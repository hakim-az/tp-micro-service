import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsString, Min, ValidateNested } from 'class-validator';

export class PlaceOrderLineDto {
  @ApiProperty() @IsString() productId!: string;
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) quantity!: number;
}

export class ShippingAddressDto {
  @ApiProperty() @IsString() street!: string;
  @ApiProperty() @IsString() city!: string;
  @ApiProperty() @IsString() zipCode!: string;
  @ApiProperty() @IsString() country!: string;
}

export class PlaceOrderDto {
  @ApiProperty({ type: [PlaceOrderLineDto] })
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => PlaceOrderLineDto)
  lines!: PlaceOrderLineDto[];

  @ApiProperty({ type: ShippingAddressDto })
  @ValidateNested() @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;
}
