import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { Roles, RolesGuard } from '../../common/roles.guard';
import { OrderStatus, UserRole } from '../../generated/prisma/client';
import { AdminService } from './admin.service';
import { BrandDto, CategoryDto, ProductDto, UpdateOrderStatusDto } from './dto/admin.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  stats() {
    return this.adminService.stats();
  }

  @Get('products')
  products() {
    return this.adminService.listProducts();
  }

  @Get('products/:id')
  product(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getProduct(id);
  }

  @Post('products')
  createProduct(@Body() dto: ProductDto) {
    return this.adminService.createProduct(dto);
  }

  @Put('products/:id')
  updateProduct(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ProductDto) {
    return this.adminService.updateProduct(id, dto);
  }

  @Delete('products/:id')
  deactivateProduct(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deactivateProduct(id);
  }

  @Get('categories')
  categories() {
    return this.adminService.listCategories();
  }

  @Post('categories')
  createCategory(@Body() dto: CategoryDto) {
    return this.adminService.createCategory(dto);
  }

  @Put('categories/:id')
  updateCategory(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CategoryDto) {
    return this.adminService.updateCategory(id, dto);
  }

  @Post('brands')
  createBrand(@Body() dto: BrandDto) {
    return this.adminService.createBrand(dto);
  }

  @Get('orders')
  orders(@Query('status') status?: OrderStatus) {
    return this.adminService.listOrders(status);
  }

  @Patch('orders/:id/status')
  updateOrderStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.adminService.updateOrderStatus(id, dto.status);
  }
}
