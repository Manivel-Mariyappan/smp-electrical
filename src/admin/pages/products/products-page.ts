import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectComponent } from '@ng-select/ng-select';
import { AgGridAngular } from 'ag-grid-angular';
import {
  CellValueChangedEvent,
  ColDef,
  GetRowIdParams,
  ICellRendererParams,
  RowClassRules,
} from 'ag-grid-community';
import { Product } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { formatInr } from '../../../app/core/utils/price';
import { categoryOptions } from '../../core/category-options';
import { AdminAlerts } from '../../core/alerts.service';
import {
  adminGridTheme,
  badge,
  pinRightOnWideScreens,
  rowButtons,
  thumbnail,
} from '../../shared/grid';
import { ProductForm } from './product-form';

type FlagKey = 'published' | 'isNew' | 'isFeatured' | 'onOffer';

const FLAG_MESSAGES: Record<FlagKey, { on: string; off: string }> = {
  published: { on: 'Published', off: 'Unpublished' },
  isNew: { on: 'Marked as new', off: 'Removed from new arrivals' },
  isFeatured: { on: 'Featured', off: 'Removed from featured' },
  onOffer: { on: 'Added to deals', off: 'Removed from deals' },
};

@Component({
  selector: 'app-products-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgGridAngular, FormsModule, NgSelectComponent],
  templateUrl: './products-page.html',
  styles: `
    .grid {
      display: block;
      height: calc(100vh - 420px);
      min-height: 420px;
    }
  `,
})
export class ProductsPage {
  readonly store = inject(ContentStore);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly alerts = inject(AdminAlerts);

  readonly theme = adminGridTheme;
  readonly categories = computed(() => categoryOptions(this.store.categories(), true));
  private readonly categoryNames = computed(
    () => new Map(this.store.categories().map((c) => [c.slug, c.name])),
  );
  readonly brands = computed(() => this.store.brands().map((b) => b.name));

  // Filters
  readonly name = signal('');
  readonly code = signal('');
  readonly category = signal<string | null>(null);
  readonly brand = signal<string | null>(null);
  readonly onlyPublished = signal(false);
  readonly onlyOffer = signal(false);
  readonly onlyLowStock = signal(false);
  readonly showDeleted = signal(false);

  readonly activeProducts = computed(() => this.store.products().filter((p) => !p.deleted));
  readonly deletedCount = computed(
    () => this.store.products().length - this.activeProducts().length,
  );
  readonly demoCount = computed(() => this.activeProducts().filter((p) => p.demo).length);

  readonly rows = computed(() => {
    const name = this.name().trim().toLowerCase();
    const code = this.code().trim().toLowerCase();
    const category = this.category();
    const inCategory = this.categories().find((c) => c.slug === category)?.slugs ?? [category];
    const brand = this.brand();

    return this.store.products().filter((p) => {
      if (p.deleted && !this.showDeleted()) return false;
      if (name && !p.name.toLowerCase().includes(name)) return false;
      if (code && !p.code.toLowerCase().includes(code)) return false;
      if (category && !p.categories.some((c) => inCategory.includes(c))) return false;
      if (brand && p.brand !== brand) return false;
      if (this.onlyPublished() && !p.published) return false;
      if (this.onlyOffer() && !p.onOffer) return false;
      if (this.onlyLowStock() && p.stockStatus === 'In stock') return false;
      return true;
    });
  });

  readonly hasFilters = computed(
    () =>
      !!(this.name() || this.code() || this.category() || this.brand()) ||
      this.onlyPublished() ||
      this.onlyOffer() ||
      this.onlyLowStock() ||
      this.showDeleted(),
  );

  readonly stats = computed(() => {
    const active = this.activeProducts();
    return [
      { label: 'Products', value: active.length },
      { label: 'Published', value: active.filter((p) => p.published).length },
      { label: 'On offer', value: active.filter((p) => p.onOffer).length },
      {
        label: 'Low / out of stock',
        value: active.filter((p) => p.stockStatus !== 'In stock').length,
      },
      { label: 'Deleted', value: this.deletedCount() },
    ];
  });

  readonly getRowId = (p: GetRowIdParams<Product>) => p.data.id;

  readonly rowClassRules: RowClassRules<Product> = {
    'row-deleted': (p) => !!p.data?.deleted,
  };

  readonly defaultColDef: ColDef<Product> = {
    sortable: true,
    filter: true,
    resizable: true,
    suppressHeaderMenuButton: true,
  };

  // Ticking flags on a deleted product would be confusing, so only allow it on active ones.
  private readonly editableIfActive = (p: { data?: Product }) => !p.data?.deleted;

  readonly columns: ColDef<Product>[] = [
    {
      headerName: '',
      colId: 'photo',
      valueGetter: (p) => p.data?.images[0] ?? '',
      width: 70,
      sortable: false,
      filter: false,
      cellRenderer: thumbnail(),
    },
    {
      headerName: 'Name',
      field: 'name',
      flex: 2,
      minWidth: 200,
      filter: 'agTextColumnFilter',
      cellRenderer: nameWithBadges,
    },
    { headerName: 'Code', field: 'code', width: 120 },
    { headerName: 'Brand', field: 'brand', width: 115 },
    {
      headerName: 'Category',
      colId: 'category',
      width: 150,
      valueGetter: (p) =>
        (p.data?.categories ?? []).map((slug) => this.categoryNames().get(slug) ?? slug).join(', '),
    },
    {
      headerName: 'Price',
      field: 'price',
      width: 105,
      type: 'rightAligned',
      filter: 'agNumberColumnFilter',
      valueFormatter: (p) => (p.value ? formatInr(p.value as number) : '—'),
    },
    {
      headerName: 'Stock',
      field: 'stockStatus',
      width: 120,
      cellRenderer: badge({
        'In stock': 'success',
        'Low stock': 'warning',
        'Out of stock': 'secondary',
        'On order': 'info',
      }),
    },
    {
      headerName: 'Live',
      headerTooltip: 'Published on the website',
      field: 'published',
      width: 78,
      editable: this.editableIfActive,
      cellDataType: 'boolean',
    },
    {
      headerName: 'Deal',
      headerTooltip: 'Shown in deals and offers',
      field: 'onOffer',
      width: 78,
      editable: this.editableIfActive,
      cellDataType: 'boolean',
    },
    {
      headerName: 'New',
      field: 'isNew',
      width: 75,
      editable: this.editableIfActive,
      cellDataType: 'boolean',
    },
    {
      headerName: 'Actions',
      colId: 'actions',
      width: 176,
      pinned: pinRightOnWideScreens(),
      sortable: false,
      filter: false,
      cellRenderer: rowButtons<Product>((product) =>
        product.deleted
          ? [
              {
                label: 'Restore',
                className: 'btn-outline-success',
                onClick: (p) => void this.restore(p),
              },
              {
                label: 'Remove',
                className: 'btn-outline-danger',
                onClick: (p) => void this.deleteForever(p),
              },
            ]
          : [
              { label: 'Edit', className: 'btn-outline-primary', onClick: (p) => this.openForm(p) },
              {
                label: 'Delete',
                className: 'btn-outline-danger',
                onClick: (p) => void this.remove(p),
              },
            ],
      ),
    },
  ];

  clearFilters(): void {
    this.name.set('');
    this.code.set('');
    this.category.set(null);
    this.brand.set(null);
    this.onlyPublished.set(false);
    this.onlyOffer.set(false);
    this.onlyLowStock.set(false);
    this.showDeleted.set(false);
  }

  openForm(product: Product | null): void {
    const ref = this.offcanvas.open(ProductForm, {
      position: 'end',
      panelClass: 'smp-offcanvas-xl',
      ariaLabelledBy: 'product-form-title',
      backdrop: 'static',
    });
    (ref.componentInstance as ProductForm).product = product;
  }

  onFlagChanged(event: CellValueChangedEvent<Product>): void {
    const key = event.colDef.field as FlagKey;
    const isOn = event.newValue as boolean;
    this.update(event.data.id, { [key]: isOn });

    const message = isOn ? FLAG_MESSAGES[key].on : FLAG_MESSAGES[key].off;
    void this.alerts.toast(`${message}: ${event.data.name}`);
  }

  // Deleting only hides the product. It can be restored with "Show deleted".
  async remove(product: Product): Promise<void> {
    const confirmed = await this.alerts.confirmDelete(
      `Delete ${product.name}?`,
      `It will be removed from the website. You can restore it later by ticking "Show deleted".`,
    );
    if (!confirmed) return;
    this.update(product.id, { deleted: true, deletedAt: new Date().toISOString() });
    void this.alerts.toast('Product deleted');
  }

  async restore(product: Product): Promise<void> {
    const confirmed = await this.alerts.confirm(
      `Restore ${product.name}?`,
      'The product will be active again. Publish it when it should appear on the website.',
      'Yes, restore',
    );
    if (!confirmed) return;
    this.update(product.id, { deleted: false, deletedAt: null });
    void this.alerts.toast(`Restored: ${product.name}`);
  }

  async deleteForever(product: Product): Promise<void> {
    const confirmed = await this.alerts.confirmDelete(
      `Delete ${product.name} permanently?`,
      `${product.code} will be removed completely and cannot be restored.`,
    );
    if (!confirmed) return;
    this.save(this.store.products().filter((p) => p.id !== product.id));
    void this.alerts.toast('Product deleted permanently');
  }

  async removeDemo(): Promise<void> {
    const confirmed = await this.alerts.confirmDelete(
      'Delete demo products?',
      `All ${this.demoCount()} demo products will be deleted. Your own products are kept.`,
    );
    if (!confirmed) return;
    const deletedAt = new Date().toISOString();
    this.save(this.store.products().map((p) => (p.demo ? { ...p, deleted: true, deletedAt } : p)));
    void this.alerts.toast('Demo products deleted');
  }

  private update(id: string, changes: Partial<Product>): void {
    this.save(this.store.products().map((p) => (p.id === id ? { ...p, ...changes } : p)));
  }

  private save(list: Product[]): void {
    try {
      this.store.saveDraft('products', list);
    } catch (err) {
      void this.alerts.error('Could not save', (err as Error).message);
    }
  }
}

function nameWithBadges(p: ICellRendererParams<Product>): HTMLElement {
  const span = document.createElement('span');
  span.textContent = String(p.value ?? '');

  const addBadge = (text: string, className: string) => {
    const el = document.createElement('span');
    el.className = `badge ms-2 ${className}`;
    el.textContent = text;
    span.append(el);
  };
  if (p.data?.deleted) addBadge('Deleted', 'text-bg-danger');
  if (p.data?.demo) addBadge('Demo', 'text-bg-light border');
  return span;
}
