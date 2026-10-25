import { Product } from '../../app/core/models';
import { OrderItem } from './admin-models';

export interface ParsedOrder {
  ref: string;
  customerName: string;
  items: OrderItem[];
  // Lines that looked like items but whose code isn't in the catalogue.
  unknown: string[];
}

// "1. LED Bulb 9W (SMP-LT-101) x 2 = ₹198"
const ITEM_LINE = /^\s*\d+\.\s*(.+?)\s*\(([A-Za-z0-9-]+)\)\s*[x×]\s*(\d+)(?:\s*=\s*₹?\s*([\d,]+))?/;

const SINGLE_ORDER =
  /order\s+(\d+)\s*[x×]\s*(.+?),\s*Code:\s*([A-Za-z0-9-]+)(?:\s*\(₹\s*([\d,]+)\s*each\))?/i;

// Reads the order messages the website sends on WhatsApp (see enquiryMessages.order).
// Prices come from the catalogue when the product is known, otherwise from the message.
export function parseOrderMessage(text: string, products: Product[]): ParsedOrder {
  const byCode = new Map(products.map((p) => [p.code.toUpperCase(), p]));
  const items: OrderItem[] = [];
  const unknown: string[] = [];

  // The single-product message: "...order 3 x LED Bulb 9W, Code: SMP-LT-101 (₹99 each)."
  const single = SINGLE_ORDER.exec(text);
  if (single) {
    const [, qty, name, code, each] = single;
    const product = byCode.get(code.toUpperCase());
    if (!product) unknown.push(`${name} (${code})`);
    items.push({
      code: product?.code ?? code.toUpperCase(),
      name: product?.name ?? name.trim(),
      quantity: Number(qty),
      price: product?.price ?? (each ? Number(each.replace(/,/g, '')) : null),
    });
  }

  for (const line of text.split(/\r?\n/)) {
    const match = ITEM_LINE.exec(line);
    if (!match) continue;
    const [, name, code, qty, amount] = match;
    const quantity = Number(qty);
    const product = byCode.get(code.toUpperCase());
    const amountInMessage = amount ? Number(amount.replace(/,/g, '')) : null;
    if (!product) unknown.push(line.trim());
    items.push({
      code: product?.code ?? code.toUpperCase(),
      name: product?.name ?? name.trim(),
      quantity,
      price: product?.price ?? (amountInMessage ? amountInMessage / quantity : null),
    });
  }

  return {
    ref: /Order ref:\s*(\S+)/i.exec(text)?.[1] ?? '',
    customerName: /^\s*Name:\s*(.+)$/im.exec(text)?.[1].trim() ?? '',
    items,
    unknown,
  };
}

export const orderTotal = (items: OrderItem[]): number =>
  items.reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0);
