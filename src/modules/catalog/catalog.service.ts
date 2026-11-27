import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../../generated/prisma/client';
import { calculateTotals } from '../../common/pricing';
import { PrismaService } from '../../prisma/prisma.service';
import { ListProductsQuery, QuoteItemDto } from './dto/catalog.dto';

const productInclude = {
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true } },
  variants: {
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }, { priceCents: 'asc' }],
  },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

export function toProductDto(product: ProductWithRelations) {
  const prices = product.variants.map((variant) => variant.priceCents);
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    kind: product.kind,
    summary: product.summary,
    description: product.description,
    imageUrl: product.imageUrl,
    specs: product.specs,
    featured: product.featured,
    category: product.category,
    brand: product.brand,
    minPriceCents: prices.length ? Math.min(...prices) : null,
    inStock: product.variants.some((variant) => variant.stock > 0),
    variants: product.variants,
  };
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  listCategories() {
    return this.prisma.category.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  listBrands() {
    return this.prisma.brand.findMany({ orderBy: { name: 'asc' } });
  }

  async listProducts(query: ListProductsQuery) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;
    const where: Prisma.ProductWhereInput = {
      active: true,
      variants: {
        some: {
          active: true,
          priceCents: {
            gte: query.minPriceCents,
            lte: query.maxPriceCents,
          },
        },
      },
    };

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { summary: { contains: term, mode: 'insensitive' } },
        { brand: { name: { contains: term, mode: 'insensitive' } } },
        { variants: { some: { colorName: { contains: term, mode: 'insensitive' } } } },
      ];
    }
    if (query.category) {
      // Incluye las subcategorías de la categoría pedida.
      where.category = {
        OR: [{ slug: query.category }, { parent: { slug: query.category } }],
      };
    }
    if (query.brand) {
      where.brand = { slug: query.brand };
    }
    if (query.kind) {
      where.kind = query.kind;
    }
    if (query.featured) {
      where.featured = true;
    }

    const products = (
      await this.prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { createdAt: 'desc' },
      })
    ).map(toProductDto);

    const byPrice = (a: { minPriceCents: number | null }, b: { minPriceCents: number | null }) =>
      (a.minPriceCents ?? 0) - (b.minPriceCents ?? 0);

    if (query.sort === 'price_asc') {
      products.sort(byPrice);
    } else if (query.sort === 'price_desc') {
      products.sort((a, b) => byPrice(b, a));
    } else if (query.sort === 'name') {
      products.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }

    return {
      total: products.length,
      page,
      pageSize,
      items: products.slice((page - 1) * pageSize, page * pageSize),
    };
  }

  async getProductBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, active: true },
      include: productInclude,
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    const related = await this.prisma.product.findMany({
      where: {
        active: true,
        categoryId: product.categoryId,
        id: { not: product.id },
      },
      include: productInclude,
      take: 4,
    });

    return { ...toProductDto(product), related: related.map(toProductDto) };
  }

  async quote(items: QuoteItemDto[]) {
    const variants = await this.prisma.productVariant.findMany({
      where: {
        id: { in: items.map((item) => item.variantId) },
        active: true,
        product: { active: true },
      },
      include: { product: { select: { name: true, slug: true, imageUrl: true } } },
    });
    const byId = new Map(variants.map((variant) => [variant.id, variant]));

    const lines = items.flatMap((item) => {
      const variant = byId.get(item.variantId);
      if (!variant) {
        return [];
      }
      const quantity = Math.min(item.quantity, Math.max(variant.stock, 0));
      return [
        {
          variantId: variant.id,
          sku: variant.sku,
          productName: variant.product.name,
          productSlug: variant.product.slug,
          imageUrl: variant.product.imageUrl,
          variantName: variant.name,
          colorHex: variant.colorHex,
          unitPriceCents: variant.priceCents,
          stock: variant.stock,
          requestedQuantity: item.quantity,
          quantity,
        },
      ];
    });

    const available = lines.filter((line) => line.quantity > 0);
    return {
      lines,
      ...calculateTotals(available, {
        freeThresholdCents: Number(
          this.configService.get<string>('FREE_SHIPPING_THRESHOLD_CENTS') ?? 6000,
        ),
        costCents: Number(
          this.configService.get<string>('SHIPPING_COST_CENTS') ?? 595,
        ),
      }),
    };
  }
}
