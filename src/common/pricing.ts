export type ShippingConfig = {
  freeThresholdCents: number;
  costCents: number;
};

export function calculateShippingCents(
  subtotalCents: number,
  config: ShippingConfig,
): number {
  if (subtotalCents <= 0 || subtotalCents >= config.freeThresholdCents) {
    return 0;
  }
  return config.costCents;
}

export function calculateTotals(
  lines: { unitPriceCents: number; quantity: number }[],
  config: ShippingConfig,
) {
  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0,
  );
  const shippingCents = calculateShippingCents(subtotalCents, config);
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
  };
}
