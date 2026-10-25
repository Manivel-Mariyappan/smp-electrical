import { enquiryMessages, normaliseWhatsappNumber, whatsappUrl } from './whatsapp.service';

describe('WhatsApp links', () => {
  it('normalises numbers to digits only', () => {
    expect(normaliseWhatsappNumber('+91 98765-43210')).toBe('919876543210');
    expect(normaliseWhatsappNumber(undefined)).toBe('');
  });

  it('builds an order message with quantity and price', () => {
    const msg = enquiryMessages.product({ name: 'LED Bulb 9W', code: 'SMP-LT-101', price: 99 }, 3);
    expect(msg).toBe(
      'Hello, I would like to order 3 x LED Bulb 9W, Code: SMP-LT-101 (₹99 each). Please confirm availability and the total price.',
    );
  });

  it('builds one message for a list of products', () => {
    const msg = enquiryMessages.order(
      'SMP-261025-1234',
      ['1. Bulb x 2 = ₹198', '2. Drill x 1'],
      198,
      'Ravi',
    );
    expect(msg).toBe(
      'Hello, I would like to order these items:\n1. Bulb x 2 = ₹198\n2. Drill x 1\n\nApprox. total: ₹198\nName: Ravi\nOrder ref: SMP-261025-1234\n\nPlease confirm availability and the final price.',
    );
    expect(enquiryMessages.order('SMP-1', ['1. Drill x 1'], null, '')).not.toContain('total');
  });

  it('encodes the message in the wa.me URL', () => {
    const url = whatsappUrl('+91 98765 43210', 'Wire 1.5 sq mm & switch')!;
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(url).toContain('%26');
    expect(url).not.toContain(' ');
  });

  it('returns null when no number is configured', () => {
    expect(whatsappUrl('', 'hi')).toBeNull();
  });
});
