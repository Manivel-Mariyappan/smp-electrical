import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef } from 'ag-grid-community';
import { ContentStore } from '../../../app/core/services/content-store';
import { formatInr } from '../../../app/core/utils/price';
import { AdminDataService } from '../../core/admin-data.service';
import { adminGridTheme, formatDate } from '../../shared/grid';
import { UiOnlyNote } from '../../shared/ui-only-note';

type View = 'all' | 'single' | 'bulk' | 'enquiry';
type Period = 'month' | '30days' | 'year' | 'all';

// One customer request: an order (single or bulk) or a product enquiry.
interface Request {
  kind: Exclude<View, 'all'>;
  date: string;
  items: { code: string; name: string; quantity: number | null; value: number | null }[];
}

// One row of the product table: how often a product was asked for.
interface ProductRow {
  code: string;
  name: string;
  category: string;
  requests: number;
  quantity: number;
  value: number;
  last: string;
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'month', label: 'This month' },
  { key: '30days', label: 'Last 30 days' },
  { key: 'year', label: 'This year' },
  { key: 'all', label: 'All time' },
];

function periodStart(period: Period): string {
  const now = new Date();
  switch (period) {
    case 'month':
      return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    case '30days':
      return new Date(Date.now() - 30 * 86_400_000).toISOString();
    case 'year':
      return new Date(now.getFullYear(), 0, 1).toISOString();
    default:
      return '';
  }
}

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgGridAngular, LowerCasePipe, RouterLink, UiOnlyNote],
  templateUrl: './dashboard-page.html',
  styles: `
    .stat {
      width: 100%;
      text-align: left;
      border: 2px solid transparent !important;
      transition:
        border-color 0.15s,
        transform 0.15s;
    }
    .stat:hover {
      transform: translateY(-2px);
    }
    .stat.active {
      border-color: var(--bs-primary) !important;
    }
  `,
})
export class DashboardPage {
  private readonly data = inject(AdminDataService);
  private readonly store = inject(ContentStore);
  private readonly table = viewChild<ElementRef<HTMLElement>>('table');

  readonly theme = adminGridTheme;
  readonly periods = PERIODS;
  readonly formatInr = formatInr;
  readonly period = signal<Period>('month');
  readonly view = signal<View>('all');

  private readonly categoryNames = computed(() => {
    const names = new Map(this.store.categories().map((c) => [c.slug, c.name]));
    return new Map(
      this.store
        .products()
        .map((p) => [p.code, p.categories.map((s) => names.get(s) ?? s).join(', ')]),
    );
  });

  private readonly requests = computed<Request[]>(() => {
    const from = periodStart(this.period());
    const orders = this.data.orders
      .all()
      .filter((o) => o.status !== 'Cancelled')
      .map<Request>((o) => ({
        kind: o.items.length > 1 ? 'bulk' : 'single',
        date: o.date,
        items: o.items.map((i) => ({
          code: i.code,
          name: i.name,
          quantity: i.quantity,
          value: i.price === null ? null : i.price * i.quantity,
        })),
      }));
    const enquiries = this.data.enquiries.all().map<Request>((e) => ({
      kind: 'enquiry',
      date: e.date,
      items: [
        e.productCode
          ? { code: e.productCode, name: e.productName, quantity: null, value: null }
          : { code: '', name: 'General enquiry (no product)', quantity: null, value: null },
      ],
    }));
    return [...orders, ...enquiries].filter((r) => r.date >= from);
  });

  readonly cards = computed(() => {
    const all = this.requests();
    const of = (kind: Request['kind']) => all.filter((r) => r.kind === kind);
    const value = (list: Request[]) =>
      list.reduce((sum, r) => sum + r.items.reduce((s, i) => s + (i.value ?? 0), 0), 0);
    return [
      {
        view: 'all' as View,
        label: 'All requests',
        count: all.length,
        note: 'Orders and enquiries together',
      },
      {
        view: 'single' as View,
        label: 'Single-product orders',
        count: of('single').length,
        note: formatInr(value(of('single'))),
      },
      {
        view: 'bulk' as View,
        label: 'Bulk orders',
        count: of('bulk').length,
        note: `${formatInr(value(of('bulk')))} · ${of('bulk').reduce((n, r) => n + r.items.length, 0)} items`,
      },
      {
        view: 'enquiry' as View,
        label: 'Product enquiries',
        count: of('enquiry').length,
        note: 'Questions without an order',
      },
    ];
  });

  readonly viewLabel = computed(() => this.cards().find((c) => c.view === this.view())!.label);

  readonly rows = computed<ProductRow[]>(() => {
    const view = this.view();
    const list = this.requests().filter((r) => view === 'all' || r.kind === view);
    const byProduct = new Map<string, ProductRow>();
    for (const r of list) {
      for (const item of r.items) {
        const key = item.code || item.name;
        const row = byProduct.get(key) ?? {
          code: item.code,
          name: item.name,
          category: this.categoryNames().get(item.code) ?? '',
          requests: 0,
          quantity: 0,
          value: 0,
          last: '',
        };
        row.requests++;
        row.quantity += item.quantity ?? 0;
        row.value += item.value ?? 0;
        if (r.date > row.last) row.last = r.date;
        byProduct.set(key, row);
      }
    }
    return [...byProduct.values()];
  });

  readonly columns: ColDef<ProductRow>[] = [
    { headerName: 'Code', field: 'code', width: 130 },
    { headerName: 'Product', field: 'name', flex: 1.6, minWidth: 220 },
    { headerName: 'Category', field: 'category', flex: 1, minWidth: 150 },
    {
      headerName: 'Requests',
      field: 'requests',
      width: 160,
      sort: 'desc',
      type: 'rightAligned',
    },
    {
      headerName: 'Qty ordered',
      field: 'quantity',
      width: 160,
      type: 'rightAligned',
      valueFormatter: (p) => (p.value ? String(p.value) : '—'),
    },
    {
      headerName: 'Order value',
      field: 'value',
      width: 140,
      type: 'rightAligned',
      valueFormatter: (p) => (p.value ? formatInr(p.value as number) : '—'),
    },
    {
      headerName: 'Last requested',
      field: 'last',
      width: 150,
      valueFormatter: (p) => formatDate(p.value as string),
    },
  ];

  show(view: View): void {
    this.view.set(view);
    this.table()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
