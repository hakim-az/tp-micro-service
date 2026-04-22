import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';

export class CreateProductDto {
  @ApiProperty() @IsString() @Length(3, 32) sku!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() description?: string;
  @ApiProperty({ description: 'Price in cents' }) @IsInt() @Min(1) priceAmount!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() priceCurrency?: string;
  @ApiProperty() @IsString() category!: string;
  @ApiProperty() @IsInt() @Min(0) initialStock!: number;
}
