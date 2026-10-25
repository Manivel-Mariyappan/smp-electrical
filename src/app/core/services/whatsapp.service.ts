import { Injectable, computed, inject } from '@angular/core';
import { Product } from '../models';
import { formatInr } from '../utils/price';
import { ContentStore } from './content-store';

// "+91 98765-43210" becomes "919876543210"
export function normaliseWhatsappNumber(raw: string | null | undefined): string {
  return (raw ?? '').replace(/\D/g, '');
}

// Returns null when no WhatsApp number is set up yet.
export function whatsappUrl(number: string | null | undefined, message: string): string | null {
  const digits = normaliseWhatsappNumber(number);
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const enquiryMessages = {
  product: (p: Pick<Product, 'name' | 'code' | 'price'>, quantity = 1) => {
    const price = p.price ? ` (${formatInr(p.price)} each)` : '';
    return `Hello, I would like to order ${quantity} x ${p.name}, Code: ${p.code}${price}. Please confirm availability and the total price.`;
  },
  // The admin reads this message back in (Orders > Paste WhatsApp order), so keep the
  // "1. Name (CODE) x 2" lines, "Name:" and "Order ref:" in this shape.
  order: (ref: string, lines: string[], total: number | null, name: string) => {
    const totalLine = total ? `\nApprox. total: ${formatInr(total)}` : '';
    const from = name ? `\nName: ${name}` : '';
    return `Hello, I would like to order these items:\n${lines.join('\n')}\n${totalLine}${from}\nOrder ref: ${ref}\n\nPlease confirm availability and the final price.`;
  },
  list: (items: string) =>
    `Hello, I need the following items:\n${items}\nPlease share the price and availability.`,
  service: (service: string) =>
    `Hello, I would like to enquire about your ${service} service. Please share the details.`,
  offer: (offer: string) => `Hello, I saw your offer "${offer}". Please share the details.`,
  general: (shopName: string) => `Hello ${shopName}, I have an enquiry.`,
};

@Injectable({ providedIn: 'root' })
export class WhatsappService {
  private readonly store = inject(ContentStore);

  readonly number = computed(() => normaliseWhatsappNumber(this.store.settings()?.whatsappNumber));
  readonly configured = computed(() => this.number().length >= 8);

  link(message: string): string | null {
    return whatsappUrl(this.number(), message);
  }

  generalLink(): string | null {
    return this.link(enquiryMessages.general(this.store.settings()?.shopName ?? 'SMP Electricals'));
  }
}
