import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '../../common/slugify';
import { OrderStatus, Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { BrandDto, CategoryDto, ProductDto } from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [orders, revenue, products, lowStock, customers] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.aggregate({
        _sum: { totalCents: true },
        where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.PENDING] } },
      }),
      this.prisma.product.count({ where: { active: true } }),
      this.prisma.productVariant.count({ where: { active: true, stock: { lte: 5 } } }),
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
    ]);
    const pending = await this.prisma.order.count({ where: { status: OrderStatus.PENDING } });

    return {
      orders,
      pendingOrders: pending,
      revenueCents: revenue._sum.totalCents ?? 0,
      activeProducts: products,
      lowStockVariants: lowStock,
      customers,
    };
  }

  listProducts() {
    return this.prisma.product.findMany({
      include: { category: true, brand: true, variants: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProduct(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { variants: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }
    return product;
  }

  async createProduct(dto: ProductDto) {
    const slug = await this.uniqueProductSlug(dto.name);
    return this.runUnique(() =>
      this.prisma.product.create({
        data: {
          ...this.productData(dto),
          slug,
          variants: { create: dto.variants.map((v, i) => ({ ...v, sortOrder: i })) },
        },
        include: { variants: true },
      }),
    );
  }

  async updateProduct(id: string, dto: ProductDto) {
    const product = await this.getProduct(id);
    const incoming = dto.variants;

    return this.runUnique(() =>
      this.prisma.$transaction(async (tx) => {
        // Se actualizan las variantes por SKU; las que ya no vienen se desactivan
        // (no se borran para conservar la referencia de pedidos históricos).
        const skus = incoming.map((v) => v.sku);
        await tx.productVariant.updateMany({
          where: { productId: id, sku: { notIn: skus } },
          data: { active: false },
        });

        for (const [index, variant] of incoming.entries()) {
          await tx.productVariant.upsert({
            where: { sku: variant.sku },
            create: { ...variant, productId: id, sortOrder: index },
            update: { ...variant, active: variant.active ?? true, sortOrder: index },
          });
        }

        return tx.product.update({
          where: { id },
          data: {
            ...this.productData(dto),
            slug: product.name === dto.name ? product.slug : await this.uniqueProductSlug(dto.name, id),
          },
          include: { variants: true },
        });
      }),
    );
  }

  async deactivateProduct(id: string) {
    await this.getProduct(id);
    await this.prisma.product.update({ where: { id }, data: { active: false } });
    return { message: 'Producto desactivado' };
  }

  listCategories() {
    return this.prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  }

  createCategory(dto: CategoryDto) {
    return this.runUnique(() =>
      this.prisma.category.create({ data: { ...dto, slug: slugify(dto.name) } }),
    );
  }

  async updateCategory(id: string, dto: CategoryDto) {
    if (dto.parentId === id) {
      throw new BadRequestException('Una categoría no puede ser su propio padre');
    }
    return this.runUnique(() =>
      this.prisma.category.update({ where: { id }, data: { ...dto, slug: slugify(dto.name) } }),
    );
  }

  createBrand(dto: BrandDto) {
    return this.runUnique(() =>
      this.prisma.brand.create({ data: { ...dto, slug: slugify(dto.name) } }),
    );
  }

  listOrders(status?: OrderStatus) {
    return this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: {
        items: true,
        user: { select: { email: true, firstName: true, lastName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async updateOrderStatus(id: string, status: OrderStatus) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Pedido no encontrado');
    }
    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Un pedido cancelado no puede cambiar de estado');
    }

    return this.prisma.$transaction(async (tx) => {
      if (status === OrderStatus.CANCELLED) {
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }
      return tx.order.update({ where: { id }, data: { status }, include: { items: true } });
    });
  }

  private productData(dto: ProductDto) {
    return {
      name: dto.name,
      kind: dto.kind,
      summary: dto.summary,
      description: dto.description,
      imageUrl: dto.imageUrl,
      specs: (dto.specs ?? {}) as Prisma.InputJsonValue,
      featured: dto.featured ?? false,
      active: dto.active ?? true,
      categoryId: dto.categoryId,
      brandId: dto.brandId ?? null,
    };
  }

  private async uniqueProductSlug(name: string, ignoreId?: string): Promise<string> {
    const base = slugify(name);
    let candidate = base;
    for (let i = 2; ; i++) {
      const existing = await this.prisma.product.findUnique({ where: { slug: candidate } });
      if (!existing || existing.id === ignoreId) {
        return candidate;
      }
      candidate = `${base}-${i}`;
    }
  }

  private async runUnique<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Ya existe un registro con ese nombre o SKU');
      }
      throw error;
    }
  }
}
