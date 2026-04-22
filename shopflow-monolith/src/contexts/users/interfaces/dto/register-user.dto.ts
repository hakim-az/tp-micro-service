import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterUserDto {
  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'SuperSecret123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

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
