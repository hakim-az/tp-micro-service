import { Body, Controller, Get, NotFoundException, Param, Post, Query, UseGuards, Inject } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, Roles, RolesGuard } from '@shopflow/shared-auth';
import { CreateProductUseCase } from '../application/create-product.use-case';
import { ListProductsUseCase } from '../application/list-products.use-case';
import { ReserveStockUseCase } from '../application/reserve-stock.use-case';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { ReserveStockDto } from './dto/reserve-stock.dto';

@ApiTags('products')
@Controller('api/products')
export class ProductsController {
  constructor(
    private readonly listUc: ListProductsUseCase,
    private readonly createUc: CreateProductUseCase,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List products (paginated)' })
  async list(@Query('page') page?: string, @Query('limit') limit?: string, @Query('category') category?: string) {
    return this.listUc.execute({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      category,
    });
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    const p = await this.products.findById(id);
    if (!p) throw new NotFoundException();
    return {
      id: p.id, sku: p.sku, name: p.name, description: p.description,
      price: p.price.amount, currency: p.price.currency,
      category: p.category, stock: p.stock,
    };
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create product (ADMIN)' })
  async create(@Body() dto: CreateProductDto) { return this.createUc.execute(dto); }
}

/**
 * Internal — stock reservation endpoints used only by the order-service
 * within the private network. Not exposed through the API gateway.
 */
@ApiTags('internal')
@Controller('internal/stock')
export class InternalStockController {
  constructor(private readonly reserve: ReserveStockUseCase) {}

  @Post('reserve')
  async reserveStock(@Body() dto: ReserveStockDto) { return this.reserve.reserve(dto.productId, dto.quantity); }

  @Post('release')
  async releaseStock(@Body() dto: ReserveStockDto) { return this.reserve.release(dto.productId, dto.quantity); }
}
