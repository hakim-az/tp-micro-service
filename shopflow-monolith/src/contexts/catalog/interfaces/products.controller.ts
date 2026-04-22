import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../shared/auth/jwt-auth.guard';
import { Roles } from '../../../shared/auth/roles.decorator';
import { RolesGuard } from '../../../shared/auth/roles.guard';
import { CreateProductUseCase } from '../application/create-product.use-case';
import { ListProductsUseCase } from '../application/list-products.use-case';
import { CreateProductDto } from './dto/create-product.dto';

@ApiTags('products')
@Controller('api/products')
export class ProductsController {
  constructor(
    private readonly list: ListProductsUseCase,
    private readonly create: CreateProductUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List products (paginated, filter by category)' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'category', required: false, example: 'electronics' })
  async listEndpoint(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('category') category?: string,
  ) {
    return this.list.execute({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      category,
    });
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create a new product (ADMIN only)' })
  async createEndpoint(@Body() dto: CreateProductDto) {
    return this.create.execute(dto);
  }
}
