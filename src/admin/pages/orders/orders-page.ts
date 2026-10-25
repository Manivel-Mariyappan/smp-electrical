import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AgGridAngular } from 'ag-grid-angular';
import { CellValueChangedEvent, ColDef } from 'ag-grid-community';
import { formatInr } from '../../../app/core/utils/price';
import { AdminDataService } from '../../core/admin-data.service';
import { Order, OrderStatus } from '../../core/admin-models';
import { AdminAlerts } from '../../core/alerts.service';
import {
  actionButtons,
  adminGridTheme,
  badge,
  formatDate,
  pinRightOnWideScreens,
} from '../../shared/grid';
import { UiOnlyNote } from '../../shared/ui-only-note';
import { ORDER_STATUSES, OrderForm } from './order-form';

const STATUS_COLORS: Record<OrderStatus, string> = {
  New: 'primary',
  Confirmed: 'info',
  Packed: 'warning',
  Delivered: 'success',
  Cancelled: 'secondary',
};

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgGridAngular, UiOnlyNote],
  templateUrl: './orders-page.html',
})
export class OrdersPage {
  readonly data = inject(AdminDataService);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly alerts = inject(AdminAlerts);

  readonly theme = adminGridTheme;
  readonly statuses = ORDER_STATUSES;
  readonly formatInr = formatInr;
  readonly search = signal('');
  readonly status = signal<OrderStatus | null>(null);
  readonly getRowId = (p: { data: Order }) => p.data.id;

  readonly rows = computed(() => {
    const s = this.status();
    return s ? this.data.orders.all().filter((o) => o.status === s) : this.data.orders.all();
  });
  readonly counts = computed(() => {
    const c = Object.fromEntries(this.statuses.map((s) => [s, 0])) as Record<OrderStatus, number>;
    for (const o of this.data.orders.all()) c[o.status]++;
    return c;
  });

  // Orders still to finish, and this month's sales (cancelled orders don't count).
  readonly summary = computed(() => {
    const month = new Date().toISOString().slice(0, 7);
    const orders = this.data.orders.all();
    const thisMonth = orders.filter((o) => o.date.startsWith(month) && o.status !== 'Cancelled');
    return {
      open: orders.filter((o) => ['New', 'Confirmed', 'Packed'].includes(o.status)).length,
      monthCount: thisMonth.length,
      monthValue: thisMonth.reduce((sum, o) => sum + o.total, 0),
      delivered: thisMonth.filter((o) => o.status === 'Delivered').length,
    };
  });

  readonly columns: ColDef<Order>[] = [
    {
      headerName: 'Date',
      field: 'date',
      width: 125,
      sort: 'desc',
      valueFormatter: (p) => formatDate(p.value as string),
    },
    { headerName: 'Order ref', field: 'ref', width: 165 },
    { headerName: 'Customer', field: 'customerName', flex: 1, minWidth: 150 },
    { headerName: 'Mobile', field: 'mobile', width: 120 },
    {
      headerName: 'Items',
      colId: 'items',
      flex: 1.6,
      minWidth: 220,
      valueGetter: (p) => (p.data?.items ?? []).map((i) => `${i.quantity} × ${i.name}`).join(', '),
      tooltipValueGetter: (p) => p.value as string,
    },
    {
      headerName: 'Total',
      field: 'total',
      width: 115,
      type: 'rightAligned',
      valueFormatter: (p) => (p.value ? formatInr(p.value as number) : '—'),
    },
    { headerName: 'Source', field: 'source', width: 115 },
    {
      headerName: 'Status',
      field: 'status',
      width: 135,
      editable: true,
      cellEditor: 'agSelectCellEditor',
      cellEditorParams: { values: ORDER_STATUSES },
      cellRenderer: badge(STATUS_COLORS),
    },
    {
      headerName: 'Actions',
      colId: 'actions',
      width: 150,
      sortable: false,
      filter: false,
      pinned: pinRightOnWideScreens(),
      cellRenderer: actionButtons<Order>(
        (o) => this.open(o),
        (o) => void this.remove(o),
      ),
    },
  ];

  open(order: Order | null): void {
    const ref = this.offcanvas.open(OrderForm, {
      position: 'end',
      panelClass: 'smp-offcanvas-lg',
      backdrop: 'static',
      ariaLabelledBy: 'order-form-title',
    });
    (ref.componentInstance as OrderForm).order = order;
  }

  // Double-click the status in the table to change it without opening the order.
  onStatusChanged(event: CellValueChangedEvent<Order>): void {
    this.data.orders.upsert({ ...event.data, updatedAt: new Date().toISOString() });
    void this.alerts.toast(`${event.data.ref} marked ${event.data.status}`);
  }

  async remove(o: Order): Promise<void> {
    if (!(await this.alerts.confirmDelete('Delete this order?', `${o.ref} · ${o.customerName}`)))
      return;
    this.data.orders.remove(o.id);
    void this.alerts.toast('Order deleted');
  }
}
