import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { ListProductsQuery, QuoteDto } from './dto/catalog.dto';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  categories() {
    return this.catalogService.listCategories();
  }

  @Get('brands')
  brands() {
    return this.catalogService.listBrands();
  }

  @Get('products')
  products(@Query() query: ListProductsQuery) {
    return this.catalogService.listProducts(query);
  }

  @Get('products/:slug')
  product(@Param('slug') slug: string) {
    return this.catalogService.getProductBySlug(slug);
  }

  @Post('quote')
  quote(@Body() dto: QuoteDto) {
    return this.catalogService.quote(dto.items);
  }
}
