const inrWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const inrPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// ₹1,250 / ₹1,250.50, with Indian grouping (₹1,23,456)
export function formatInr(value: number): string {
  return (Number.isInteger(value) ? inrWhole : inrPaise).format(value);
}

// Whole-number discount, or null when there is nothing to show.
export function discountPercent(mrp: number | null, price: number | null): number | null {
  if (!mrp || !price || price >= mrp) return null;
  return Math.round(((mrp - price) / mrp) * 100);
}

export const UNIT_LABELS: Record<string, string> = {
  piece: 'per piece',
  pair: 'per pair',
  set: 'per set',
  box: 'per box',
  pack: 'per pack',
  metre: 'per metre',
  coil: 'per coil',
  kg: 'per kg',
  litre: 'per litre',
};
