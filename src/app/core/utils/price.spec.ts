import { discountPercent, formatInr } from './price';

describe('price helpers', () => {
  it('formats rupees with Indian grouping', () => {
    expect(formatInr(1250)).toBe('₹1,250');
    expect(formatInr(123456)).toBe('₹1,23,456');
    expect(formatInr(99.5)).toBe('₹99.50');
  });

  it('works out the discount from MRP and price', () => {
    expect(discountPercent(1000, 800)).toBe(20);
    expect(discountPercent(1499, 1199)).toBe(20);
  });

  it('shows no discount when there is no saving', () => {
    expect(discountPercent(null, 500)).toBeNull();
    expect(discountPercent(500, null)).toBeNull();
    expect(discountPercent(500, 500)).toBeNull();
    expect(discountPercent(500, 600)).toBeNull();
  });
});
