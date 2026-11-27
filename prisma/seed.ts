import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'argon2';
import { PrismaClient, ProductKind } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

type SeedVariant = {
  sku: string;
  name: string;
  colorName?: string;
  colorHex?: string;
  priceCents: number;
  compareAtCents?: number;
  stock: number;
};

type SeedProduct = {
  name: string;
  slug: string;
  kind: ProductKind;
  category: string;
  brand?: string;
  summary: string;
  description: string;
  featured?: boolean;
  specs?: Record<string, string>;
  variants: SeedVariant[];
};

const categories = [
  { slug: 'pintura-interior', name: 'Pintura de interior', description: 'Plásticas y acabados para paredes y techos.' },
  { slug: 'pintura-exterior', name: 'Pintura de exterior', description: 'Fachadas y superficies expuestas a la intemperie.' },
  { slug: 'esmaltes-barnices', name: 'Esmaltes y barnices', description: 'Madera, metal y carpintería.' },
  { slug: 'imprimaciones', name: 'Imprimaciones y selladores', description: 'La base perfecta antes de pintar.' },
  { slug: 'accesorios', name: 'Accesorios', description: 'Brochas, rodillos, cintas y protección.' },
  { slug: 'equipamiento', name: 'Equipamiento', description: 'Pistolas, lijadoras, escaleras y protección personal.' },
];

const brands = [
  { slug: 'adriana-decor', name: 'Adriana Decor' },
  { slug: 'colorsuave', name: 'ColorSuave' },
  { slug: 'maestro-pintor', name: 'Maestro Pintor' },
];

const wall = [
  ['Blanco nieve', '#FFFFFF'],
  ['Arena', '#E8DCC8'],
  ['Gris perla', '#D9D9D6'],
  ['Verde salvia', '#B7C4A8'],
  ['Azul bruma', '#B9CBD9'],
];

const products: SeedProduct[] = [
  {
    name: 'Pintura plástica mate interior Suave',
    slug: 'pintura-plastica-mate-interior-suave',
    kind: ProductKind.PAINT,
    category: 'pintura-interior',
    brand: 'adriana-decor',
    featured: true,
    summary: 'Acabado mate aterciopelado, lavable y de bajo olor.',
    description:
      'Pintura plástica de alta cubrición para paredes y techos interiores. Fácil de aplicar, sin salpicaduras y con muy bajo olor, ideal para dormitorios y salones.',
    specs: { Acabado: 'Mate', Rendimiento: '10-12 m²/L', Secado: '2 h al tacto', Aplicación: 'Brocha, rodillo o pistola' },
    variants: wall.flatMap(([colorName, colorHex], i) => [
      { sku: `PSM-4L-${i}`, name: `4 L · ${colorName}`, colorName, colorHex, priceCents: 2495, stock: 40 },
      { sku: `PSM-15L-${i}`, name: `15 L · ${colorName}`, colorName, colorHex, priceCents: 7995, compareAtCents: 8995, stock: 15 },
    ]),
  },
  {
    name: 'Pintura lavable satinada Hogar',
    slug: 'pintura-lavable-satinada-hogar',
    kind: ProductKind.PAINT,
    category: 'pintura-interior',
    brand: 'colorsuave',
    featured: true,
    summary: 'Satinada, resistente al roce y a las manchas. Ideal para cocinas y pasillos.',
    description: 'Película lavable y resistente al frote húmedo, con un satinado discreto que realza los colores sin reflejos molestos.',
    specs: { Acabado: 'Satinado', Rendimiento: '9-11 m²/L', Lavabilidad: 'Clase 1' },
    variants: [
      { sku: 'PLS-075-B', name: '0,75 L · Blanco', colorName: 'Blanco', colorHex: '#FFFFFF', priceCents: 1195, stock: 30 },
      { sku: 'PLS-4-B', name: '4 L · Blanco', colorName: 'Blanco', colorHex: '#FFFFFF', priceCents: 3295, stock: 25 },
      { sku: 'PLS-4-C', name: '4 L · Coral suave', colorName: 'Coral suave', colorHex: '#F4B9A4', priceCents: 3495, stock: 12 },
    ],
  },
  {
    name: 'Pintura de fachada Elastic Plus',
    slug: 'pintura-fachada-elastic-plus',
    kind: ProductKind.PAINT,
    category: 'pintura-exterior',
    brand: 'maestro-pintor',
    summary: 'Elástica e impermeable. Protege la fachada frente a lluvia y moho.',
    description: 'Pintura al agua con alta elasticidad que puentea microfisuras y resiste los cambios de temperatura.',
    specs: { Acabado: 'Mate', Rendimiento: '6-8 m²/L', Protección: 'Antimoho' },
    variants: [
      { sku: 'PFE-4-B', name: '4 L · Blanco', colorName: 'Blanco', colorHex: '#FFFFFF', priceCents: 3995, stock: 20 },
      { sku: 'PFE-15-B', name: '15 L · Blanco', colorName: 'Blanco', colorHex: '#FFFFFF', priceCents: 11995, stock: 10 },
      { sku: 'PFE-15-A', name: '15 L · Arena', colorName: 'Arena', colorHex: '#E8DCC8', priceCents: 12495, stock: 8 },
    ],
  },
  {
    name: 'Esmalte al agua satinado madera y metal',
    slug: 'esmalte-agua-satinado',
    kind: ProductKind.PAINT,
    category: 'esmaltes-barnices',
    brand: 'colorsuave',
    featured: true,
    summary: 'Esmalte sin olor para puertas, ventanas y muebles.',
    description: 'Esmalte acrílico al agua de secado rápido, no amarillea y es fácil de limpiar.',
    specs: { Acabado: 'Satinado', Rendimiento: '12-14 m²/L', Secado: '1 h al tacto' },
    variants: [
      { sku: 'EAS-075-B', name: '0,75 L · Blanco', colorName: 'Blanco', colorHex: '#FFFFFF', priceCents: 1895, stock: 25 },
      { sku: 'EAS-075-N', name: '0,75 L · Negro', colorName: 'Negro', colorHex: '#1F1F24', priceCents: 1895, stock: 18 },
      { sku: 'EAS-075-I', name: '0,75 L · Azul índigo', colorName: 'Azul índigo', colorHex: '#3B3A8C', priceCents: 1995, stock: 10 },
    ],
  },
  {
    name: 'Barniz al agua incoloro para madera',
    slug: 'barniz-agua-incoloro',
    kind: ProductKind.PAINT,
    category: 'esmaltes-barnices',
    brand: 'maestro-pintor',
    summary: 'Protege y realza la veta sin amarillear.',
    description: 'Barniz transparente de alta resistencia al desgaste para suelos, mesas y puertas interiores.',
    specs: { Acabado: 'Mate o satinado', Rendimiento: '12 m²/L' },
    variants: [
      { sku: 'BAI-075-M', name: '0,75 L · Mate', priceCents: 1695, stock: 22 },
      { sku: 'BAI-075-S', name: '0,75 L · Satinado', priceCents: 1695, stock: 20 },
    ],
  },
  {
    name: 'Imprimación selladora multisuperficie',
    slug: 'imprimacion-selladora-multisuperficie',
    kind: ProductKind.PAINT,
    category: 'imprimaciones',
    brand: 'adriana-decor',
    summary: 'Uniformiza la absorción y mejora la adherencia.',
    description: 'Fondo al agua para yeso, ladrillo, hormigón y paredes ya pintadas.',
    specs: { Rendimiento: '10-14 m²/L', Secado: '1 h' },
    variants: [
      { sku: 'IMS-4', name: '4 L', priceCents: 2195, stock: 30 },
      { sku: 'IMS-15', name: '15 L', priceCents: 6495, stock: 12 },
    ],
  },
  {
    name: 'Rodillo antigoteo microfibra 22 cm',
    slug: 'rodillo-antigoteo-microfibra-22',
    kind: ProductKind.ACCESSORY,
    category: 'accesorios',
    brand: 'maestro-pintor',
    featured: true,
    summary: 'Pelo medio, ideal para paredes lisas y ligeramente rugosas.',
    description: 'Rodillo de microfibra con mango ergonómico. Carga mucha pintura y no deja pelusa.',
    variants: [
      { sku: 'ROD-22', name: '22 cm', priceCents: 695, stock: 60 },
      { sku: 'ROD-22-P2', name: 'Pack 2 uds · 22 cm', priceCents: 1195, stock: 35 },
    ],
  },
  {
    name: 'Brocha de cerda mixta plana',
    slug: 'brocha-cerda-mixta-plana',
    kind: ProductKind.ACCESSORY,
    category: 'accesorios',
    brand: 'maestro-pintor',
    summary: 'Para esmaltes, barnices y recortes.',
    description: 'Brocha profesional de cerda mixta, virola inoxidable y mango de madera.',
    variants: [
      { sku: 'BRO-30', name: '30 mm', priceCents: 395, stock: 50 },
      { sku: 'BRO-50', name: '50 mm', priceCents: 595, stock: 50 },
      { sku: 'BRO-70', name: '70 mm', priceCents: 795, stock: 40 },
    ],
  },
  {
    name: 'Cinta de carrocero delicada',
    slug: 'cinta-carrocero-delicada',
    kind: ProductKind.ACCESSORY,
    category: 'accesorios',
    brand: 'colorsuave',
    summary: 'Bordes limpios sin dañar la superficie.',
    description: 'Cinta de enmascarar de baja adherencia, apta para superficies recién pintadas.',
    variants: [
      { sku: 'CIN-25-50', name: '25 mm x 50 m', priceCents: 349, stock: 80 },
      { sku: 'CIN-38-50', name: '38 mm x 50 m', priceCents: 449, stock: 70 },
    ],
  },
  {
    name: 'Kit de pintura: bandeja, rodillo y cubeta',
    slug: 'kit-pintura-bandeja-rodillo',
    kind: ProductKind.ACCESSORY,
    category: 'accesorios',
    brand: 'adriana-decor',
    summary: 'Todo lo necesario para empezar a pintar tu habitación.',
    description: 'Incluye bandeja, rodillo de 22 cm, mini rodillo, brocha y lona de protección.',
    variants: [{ sku: 'KIT-HAB', name: 'Kit habitación', priceCents: 1995, compareAtCents: 2495, stock: 25 }],
  },
  {
    name: 'Pistola de pintura eléctrica HVLP 600 W',
    slug: 'pistola-pintura-electrica-hvlp',
    kind: ProductKind.EQUIPMENT,
    category: 'equipamiento',
    brand: 'maestro-pintor',
    featured: true,
    summary: 'Acabado uniforme en paredes, techos y muebles.',
    description: 'Pistola eléctrica con tres modos de pulverización y depósito de 800 ml. Ahorra tiempo en grandes superficies.',
    specs: { Potencia: '600 W', Depósito: '800 ml', Cable: '3 m' },
    variants: [{ sku: 'PIS-600', name: '600 W', priceCents: 8995, compareAtCents: 10995, stock: 9 }],
  },
  {
    name: 'Escalera telescópica de aluminio',
    slug: 'escalera-telescopica-aluminio',
    kind: ProductKind.EQUIPMENT,
    category: 'equipamiento',
    brand: 'maestro-pintor',
    summary: 'Compacta al plegar, segura al trabajar.',
    description: 'Escalera telescópica con bloqueo de seguridad y peldaños antideslizantes.',
    variants: [
      { sku: 'ESC-26', name: '2,6 m', priceCents: 7495, stock: 7 },
      { sku: 'ESC-32', name: '3,2 m', priceCents: 8995, stock: 5 },
    ],
  },
  {
    name: 'Mono de protección desechable',
    slug: 'mono-proteccion-desechable',
    kind: ProductKind.EQUIPMENT,
    category: 'equipamiento',
    brand: 'adriana-decor',
    summary: 'Cobertura completa con capucha. Transpirable.',
    description: 'Mono ligero para pintar o lijar sin ensuciarte.',
    variants: [
      { sku: 'MON-M', name: 'Talla M', priceCents: 395, stock: 40 },
      { sku: 'MON-L', name: 'Talla L', priceCents: 395, stock: 40 },
      { sku: 'MON-XL', name: 'Talla XL', priceCents: 395, stock: 30 },
    ],
  },
];

async function main() {
  for (const [index, category] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: { ...category, sortOrder: index },
      update: { name: category.name, description: category.description, sortOrder: index },
    });
  }
  for (const brand of brands) {
    await prisma.brand.upsert({ where: { slug: brand.slug }, create: brand, update: { name: brand.name } });
  }

  const categoryIds = new Map((await prisma.category.findMany()).map((c) => [c.slug, c.id]));
  const brandIds = new Map((await prisma.brand.findMany()).map((b) => [b.slug, b.id]));

  for (const item of products) {
    const data = {
      name: item.name,
      kind: item.kind,
      summary: item.summary,
      description: item.description,
      specs: item.specs ?? {},
      featured: item.featured ?? false,
      categoryId: categoryIds.get(item.category)!,
      brandId: item.brand ? brandIds.get(item.brand) : null,
    };
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      create: { ...data, slug: item.slug },
      update: data,
    });

    for (const [index, variant] of item.variants.entries()) {
      await prisma.productVariant.upsert({
        where: { sku: variant.sku },
        create: { ...variant, productId: product.id, sortOrder: index },
        update: { ...variant, sortOrder: index },
      });
    }
  }

  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@adrianadecor.es').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminPassword) {
    await prisma.user.upsert({
      where: { email: adminEmail },
      create: {
        email: adminEmail,
        passwordHash: await hash(adminPassword),
        firstName: 'Adriana',
        lastName: 'Decor',
        role: 'ADMIN',
      },
      update: { role: 'ADMIN' },
    });
  }

  console.log(`Seed completado: ${products.length} productos, admin ${adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
