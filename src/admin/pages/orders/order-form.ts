import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveOffcanvas, NgbDateStruct, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectComponent } from '@ng-select/ng-select';
import { ContentStore } from '../../../app/core/services/content-store';
import { newOrderRef } from '../../../app/core/services/order-list';
import { formatInr } from '../../../app/core/utils/price';
import { AdminDataService } from '../../core/admin-data.service';
import { Order, OrderItem, OrderSource, OrderStatus } from '../../core/admin-models';
import { AdminAlerts } from '../../core/alerts.service';
import { newId } from '../../core/local-collection';
import { NumbersOnlyDirective } from '../../core/numbers-only.directive';
import { orderTotal, parseOrderMessage } from '../../core/order-message';
import { AdminCard } from '../../shared/admin-card';

const toStruct = (iso: string): NgbDateStruct => {
  const d = new Date(iso);
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
};
const fromStruct = (s: NgbDateStruct | null): string =>
  s ? new Date(s.year, s.month - 1, s.day, 12).toISOString() : new Date().toISOString();

const ORDER_SOURCES: OrderSource[] = ['WhatsApp', 'Phone call', 'Walk-in'];
export const ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Confirmed',
  'Packed',
  'Delivered',
  'Cancelled',
];

@Component({
  selector: 'app-order-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgbInputDatepicker,
    NumbersOnlyDirective,
    AdminCard,
  ],
  templateUrl: './order-form.html',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
  `,
})
export class OrderForm implements OnInit {
  private readonly data = inject(AdminDataService);
  private readonly store = inject(ContentStore);
  private readonly fb = inject(FormBuilder);
  private readonly alerts = inject(AdminAlerts);
  readonly offcanvas = inject(NgbActiveOffcanvas);
  readonly formatInr = formatInr;

  // null when adding a new order
  order: Order | null = null;

  readonly sources = ORDER_SOURCES;
  readonly statuses = ORDER_STATUSES;
  readonly submitted = signal(false);
  readonly pasted = signal('');
  readonly pasteResult = signal<{ ok: boolean; text: string; unknown: string[] } | null>(null);
  readonly total = signal(0);

  readonly products = computed(() =>
    this.store
      .products()
      .filter((p) => !p.deleted)
      .map((p) => ({ code: p.code, name: p.name, price: p.price, label: `${p.code} · ${p.name}` })),
  );

  readonly form = this.fb.group({
    ref: this.fb.nonNullable.control('', Validators.required),
    date: this.fb.control<NgbDateStruct | null>(toStruct(new Date().toISOString())),
    customerName: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(80)]),
    mobile: this.fb.nonNullable.control('', Validators.pattern(/^\d{10}$/)),
    source: this.fb.nonNullable.control<OrderSource>('WhatsApp'),
    status: this.fb.nonNullable.control<OrderStatus>('New'),
    items: this.fb.array([this.itemGroup()]),
    notes: this.fb.nonNullable.control(''),
  });

  ngOnInit(): void {
    const o = this.order;
    if (o) {
      this.form.controls.items.clear();
      o.items.forEach((item) => this.form.controls.items.push(this.itemGroup(item)));
      this.form.patchValue({ ...o, date: toStruct(o.date) });
    } else {
      this.form.controls.ref.setValue(newOrderRef());
    }
    this.updateTotal();
    this.form.controls.items.valueChanges.subscribe(() => this.updateTotal());
  }

  private itemGroup(item?: OrderItem) {
    return this.fb.group({
      code: this.fb.control<string | null>(item?.code || null),
      name: this.fb.nonNullable.control(item?.name ?? ''),
      quantity: this.fb.control<string | number | null>(item?.quantity ?? 1),
      price: this.fb.control<string | number | null>(item?.price ?? null),
    });
  }

  addItem(): void {
    this.form.controls.items.push(this.itemGroup());
  }

  removeItem(index: number): void {
    this.form.controls.items.removeAt(index);
    if (!this.form.controls.items.length) this.addItem();
  }

  // Picking a product fills in its name and today's price; both can still be changed.
  onProduct(index: number, product: { name: string; price: number | null } | undefined): void {
    if (!product) return;
    this.form.controls.items.at(index).patchValue({ name: product.name, price: product.price });
  }

  lineTotal(index: number): number | null {
    const v = this.form.controls.items.at(index).getRawValue();
    const price = Number(v.price);
    return price ? price * (Number(v.quantity) || 0) : null;
  }

  readMessage(): void {
    const parsed = parseOrderMessage(this.pasted(), this.store.products());
    if (!parsed.items.length) {
      this.pasteResult.set({
        ok: false,
        text: 'No items found. Paste the whole message sent from the website, starting with "Hello, I would like to order".',
        unknown: [],
      });
      return;
    }
    this.form.controls.items.clear();
    parsed.items.forEach((item) => this.form.controls.items.push(this.itemGroup(item)));
    this.form.patchValue({
      source: 'WhatsApp',
      ...(parsed.ref && { ref: parsed.ref }),
      ...(parsed.customerName && { customerName: parsed.customerName }),
    });
    this.pasteResult.set({
      ok: true,
      text: `Filled in ${parsed.items.length} item(s)${parsed.customerName ? ` for ${parsed.customerName}` : ''}. Add the customer's mobile number from the WhatsApp chat.`,
      unknown: parsed.unknown,
    });
  }

  invalid(name: 'customerName' | 'mobile' | 'ref'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  private items(): OrderItem[] {
    return this.form.controls.items
      .getRawValue()
      .map((i) => ({
        code: i.code ?? '',
        name: i.name.trim(),
        quantity: Number(i.quantity) || 0,
        price: i.price === null || i.price === '' ? null : Number(i.price),
      }))
      .filter((i) => i.name && i.quantity > 0);
  }

  private updateTotal(): void {
    this.total.set(orderTotal(this.items()));
  }

  async save(): Promise<void> {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    const items = this.items();
    if (this.form.invalid || !items.length) {
      void this.alerts.error(
        'Please check the form',
        items.length
          ? 'Customer name and order ref are required, and the mobile number must have 10 digits.'
          : 'Add at least one item with a name and quantity.',
      );
      return;
    }
    const v = this.form.getRawValue();
    const duplicate = this.data.orders
      .all()
      .find((o) => o.ref === v.ref.trim() && o.id !== this.order?.id);
    if (
      duplicate &&
      !(await this.alerts.confirm(
        'This order is already logged',
        `${duplicate.ref} was saved for ${duplicate.customerName}. Save it again as a separate order?`,
        'Yes, save again',
        'warning',
      ))
    )
      return;
    if (this.order && !duplicate && !(await this.alerts.confirm('Update this order?', v.ref)))
      return;

    const record: Order = {
      id: this.order?.id ?? newId('ord'),
      ref: v.ref.trim(),
      date: fromStruct(v.date),
      customerName: v.customerName.trim(),
      mobile: String(v.mobile),
      source: v.source,
      status: v.status,
      items,
      total: orderTotal(items),
      notes: v.notes.trim(),
      updatedAt: new Date().toISOString(),
    };
    this.data.orders.upsert(record);
    this.offcanvas.close(record);
    void this.alerts.success(this.order ? 'Order updated' : 'Order saved', record.ref);
  }
}
