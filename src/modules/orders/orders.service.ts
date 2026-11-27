import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { calculateTotals } from '../../common/pricing';
import { PrismaService } from '../../prisma/prisma.service';
import { AddressesService } from '../addresses/addresses.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly addressesService: AddressesService,
  ) {}

  async create(userId: string, dto: CreateOrderDto) {
    const address = await this.addressesService.findOwned(userId, dto.addressId);

    // Se agrupan variantes repetidas para no saltarse el control de stock.
    const quantities = new Map<string, number>();
    for (const item of dto.items) {
      quantities.set(item.variantId, (quantities.get(item.variantId) ?? 0) + item.quantity);
    }

    return this.prisma.$transaction(async (tx) => {
      const variants = await tx.productVariant.findMany({
        where: { id: { in: [...quantities.keys()] }, active: true, product: { active: true } },
        include: { product: { select: { name: true } } },
      });

      if (variants.length !== quantities.size) {
        throw new BadRequestException('Algún producto ya no está disponible');
      }

      const lines = variants.map((variant) => ({
        variant,
        quantity: quantities.get(variant.id) ?? 0,
        unitPriceCents: variant.priceCents,
      }));

      for (const line of lines) {
        // Descuento atómico: solo prospera si queda stock suficiente.
        const updated = await tx.productVariant.updateMany({
          where: { id: line.variant.id, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });
        if (updated.count === 0) {
          throw new BadRequestException(
            `Stock insuficiente para ${line.variant.product.name} (${line.variant.name})`,
          );
        }
      }

      const totals = calculateTotals(lines, {
        freeThresholdCents: Number(
          this.configService.get<string>('FREE_SHIPPING_THRESHOLD_CENTS') ?? 6000,
        ),
        costCents: Number(this.configService.get<string>('SHIPPING_COST_CENTS') ?? 595),
      });

      return tx.order.create({
        data: {
          userId,
          paymentMethod: dto.paymentMethod,
          notes: dto.notes,
          ...totals,
          shippingAddress: {
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2,
            city: address.city,
            province: address.province,
            postalCode: address.postalCode,
            country: address.country,
          },
          items: {
            create: lines.map((line) => ({
              variantId: line.variant.id,
              productName: line.variant.product.name,
              variantName: line.variant.name,
              sku: line.variant.sku,
              unitPriceCents: line.unitPriceCents,
              quantity: line.quantity,
            })),
          },
        },
        include: { items: true },
      });
    });
  }

  list(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(userId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Pedido no encontrado');
    }
    return order;
  }
}
