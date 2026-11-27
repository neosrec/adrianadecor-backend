import { calculateTotals } from './pricing';
import { slugify } from './slugify';

const config = { freeThresholdCents: 6000, costCents: 595 };

describe('calculateTotals', () => {
  it('añade el coste de envío por debajo del umbral', () => {
    expect(
      calculateTotals([{ unitPriceCents: 1500, quantity: 2 }], config),
    ).toEqual({ subtotalCents: 3000, shippingCents: 595, totalCents: 3595 });
  });

  it('envía gratis al alcanzar el umbral', () => {
    expect(
      calculateTotals([{ unitPriceCents: 3000, quantity: 2 }], config),
    ).toEqual({ subtotalCents: 6000, shippingCents: 0, totalCents: 6000 });
  });

  it('no cobra envío en un carrito vacío', () => {
    expect(calculateTotals([], config).totalCents).toBe(0);
  });
});

describe('slugify', () => {
  it('normaliza acentos y símbolos', () => {
    expect(slugify('Esmalte Sintético & Barniz 0,75 L')).toBe(
      'esmalte-sintetico-barniz-0-75-l',
    );
  });
});
