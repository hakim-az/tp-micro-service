import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'ELEC-999' })
  @IsString()
  @Length(3, 32)
  sku!: string;

  @ApiProperty({ example: 'USB-C Cable' })
  @IsString()
  name!: string;

  @ApiProperty({ required: false, example: 'High-speed USB-C to USB-C cable, 1m' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1500, description: 'Price in smallest currency unit (cents)' })
  @IsInt()
  @Min(1)
  priceAmount!: number;

  @ApiProperty({ required: false, example: 'EUR' })
  @IsOptional()
  @IsString()
  priceCurrency?: string;

  @ApiProperty({ example: 'electronics' })
  @IsString()
  category!: string;

  @ApiProperty({ example: 100 })
  @IsInt()
  @Min(0)
  initialStock!: number;
}
