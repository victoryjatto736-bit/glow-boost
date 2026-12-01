// Selling price per 1,000 = provider cost in naira × (1 + markup%) + flat naira markup.
export function sellPrice(rate: number, s: { fx_rate: number; markup_percent: number; markup_flat: number }) {
  const cost = rate * s.fx_rate;
  return Math.round((cost * (1 + s.markup_percent / 100) + s.markup_flat) * 100) / 100;
}
