import { Product } from '../../app/core/models';
import { enquiryMessages } from '../../app/core/services/whatsapp.service';
import { orderTotal, parseOrderMessage } from './order-message';

const bulb = { code: 'SMP-LT-101', name: 'LED Bulb 9W', price: 99 } as Product;

describe('parseOrderMessage', () => {
  it('reads back the message the website sends', () => {
    const text = enquiryMessages.order(
      'SMP-261025-4821',
      ['1. LED Bulb 9W (SMP-LT-101) x 2 = ₹198', '2. Old Switch (SMP-XX-999) x 3 = ₹1,500'],
      1698,
      'Ravi',
    );
    const order = parseOrderMessage(text, [bulb]);

    expect(order.ref).toBe('SMP-261025-4821');
    expect(order.customerName).toBe('Ravi');
    expect(order.items).toEqual([
      { code: 'SMP-LT-101', name: 'LED Bulb 9W', quantity: 2, price: 99 },
      { code: 'SMP-XX-999', name: 'Old Switch', quantity: 3, price: 500 },
    ]);
    expect(order.unknown.length).toBe(1);
    expect(orderTotal(order.items)).toBe(1698);
  });

  it('reads the single-product order message', () => {
    const order = parseOrderMessage(enquiryMessages.product(bulb, 3), [bulb]);
    expect(order.items).toEqual([
      { code: 'SMP-LT-101', name: 'LED Bulb 9W', quantity: 3, price: 99 },
    ]);
  });

  it('returns no items for an ordinary message', () => {
    const order = parseOrderMessage('Hi, do you have 4 sq mm wire?', [bulb]);
    expect(order.items).toEqual([]);
    expect(order.ref).toBe('');
  });
});
