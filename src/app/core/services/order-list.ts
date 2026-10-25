import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Product } from '../models';
import { formatInr } from '../utils/price';
import { ContentStore } from './content-store';
import { WhatsappService, enquiryMessages } from './whatsapp.service';

const STORAGE_KEY = 'smp.order-list';
const REF_KEY = 'smp.order-ref';
const MAX_QUANTITY = 9999;

// e.g. SMP-261025-4821: the date plus four random digits, enough for a local shop.
export function newOrderRef(date = new Date()): string {
  const yymmdd = [date.getFullYear() % 100, date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `SMP-${yymmdd}-${random}`;
}

function readRef(): string {
  try {
    return localStorage.getItem(REF_KEY) ?? '';
  } catch {
    return '';
  }
}

interface SavedItem {
  code: string;
  quantity: number;
}

export interface OrderLine {
  product: Product;
  quantity: number;
  amount: number | null;
}

function readSaved(): SavedItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(items) ? items.filter((i) => i?.code && i.quantity > 0) : [];
  } catch {
    return [];
  }
}

// Products the customer has picked, sent to the shop together in one WhatsApp message.
// Kept in localStorage so the list survives a page refresh.
@Injectable({ providedIn: 'root' })
export class OrderList {
  private readonly store = inject(ContentStore);
  private readonly whatsapp = inject(WhatsappService);

  private readonly items = signal<SavedItem[]>(readSaved());
  // One reference per list, so the shop can match the WhatsApp message to the order it logs.
  readonly ref = signal(readRef() || newOrderRef());
  readonly panelOpen = signal(false);
  readonly customerName = signal('');

  readonly lines = computed<OrderLine[]>(() => {
    const byCode = new Map(this.store.products().map((p) => [p.code, p]));
    return this.items()
      .map((item) => ({ product: byCode.get(item.code)!, quantity: item.quantity }))
      .filter((line) => line.product && !line.product.deleted)
      .map((line) => ({
        ...line,
        amount: line.product.price ? line.product.price * line.quantity : null,
      }));
  });

  readonly count = computed(() => this.lines().length);
  readonly total = computed(() => this.lines().reduce((sum, l) => sum + (l.amount ?? 0), 0));
  // Some products are "ask for price", so the total is only part of the bill.
  readonly hasUnpricedItems = computed(() => this.lines().some((l) => l.amount === null));

  readonly whatsappHref = computed(() => {
    if (!this.count()) return null;
    const lines = this.lines().map((l, i) => {
      const amount = l.amount ? ` = ${formatInr(l.amount)}` : '';
      return `${i + 1}. ${l.product.name} (${l.product.code}) x ${l.quantity}${amount}`;
    });
    return this.whatsapp.link(
      enquiryMessages.order(this.ref(), lines, this.total() || null, this.customerName().trim()),
    );
  });

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
        localStorage.setItem(REF_KEY, this.ref());
      } catch {
        // Private browsing can block storage; the list still works for this visit.
      }
    });
  }

  quantityOf(code: string): number {
    return this.items().find((i) => i.code === code)?.quantity ?? 0;
  }

  add(product: Product, quantity = 1): void {
    const current = this.quantityOf(product.code);
    this.setQuantity(product.code, current + quantity);
  }

  setQuantity(code: string, quantity: number): void {
    const qty = Math.min(MAX_QUANTITY, Math.max(0, Math.floor(quantity) || 0));
    this.items.update((items) => {
      if (!qty) return items.filter((i) => i.code !== code);
      if (!items.some((i) => i.code === code)) return [...items, { code, quantity: qty }];
      return items.map((i) => (i.code === code ? { code, quantity: qty } : i));
    });
  }

  remove(code: string): void {
    this.setQuantity(code, 0);
  }

  // A cleared list starts a new order with a new reference.
  clear(): void {
    this.items.set([]);
    this.ref.set(newOrderRef());
  }
}
