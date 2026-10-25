import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AgGridAngular } from 'ag-grid-angular';
import { CellValueChangedEvent, ColDef, ICellRendererParams } from 'ag-grid-community';
import { Brand } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { assetUrl } from '../../../app/core/utils/url';
import { AdminAlerts } from '../../core/alerts.service';
import { actionButtons, adminGridTheme, pinRightOnWideScreens } from '../../shared/grid';
import { BrandForm } from './brand-form';

@Component({
  selector: 'app-brands-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgGridAngular],
  template: `
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex flex-wrap align-items-center gap-2 py-3">
        <input
          type="search"
          class="form-control form-control-sm"
          style="max-width: 320px"
          placeholder="Search by brand name"
          (input)="search.set($any($event.target).value)"
        />
        <button type="button" class="btn btn-sm btn-primary ms-auto" (click)="open(null)">
          + Add brand
        </button>
      </div>
      <ag-grid-angular
        style="display: block; height: calc(100vh - 230px); min-height: 400px"
        [theme]="theme"
        [rowData]="store.brands()"
        [columnDefs]="columns"
        [defaultColDef]="{
          sortable: true,
          filter: true,
          resizable: true,
          suppressHeaderMenuButton: true,
        }"
        [getRowId]="getRowId"
        [quickFilterText]="search()"
        [rowHeight]="60"
        (cellValueChanged)="onActiveChanged($event)"
      />
    </div>
    <p class="small text-body-secondary mt-2">
      Brands with no published products are not shown on the website.
    </p>
  `,
})
export class BrandsPage {
  readonly store = inject(ContentStore);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly alerts = inject(AdminAlerts);

  readonly theme = adminGridTheme;
  readonly search = signal('');
  readonly getRowId = (p: { data: Brand }) => p.data.id;

  private readonly productCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const p of this.store.products()) {
      if (!p.deleted) counts.set(p.brand, (counts.get(p.brand) ?? 0) + 1);
    }
    return counts;
  });

  readonly columns: ColDef<Brand>[] = [
    {
      headerName: 'Logo',
      field: 'logo',
      width: 120,
      sortable: false,
      filter: false,
      cellRenderer: logoOrName,
    },
    { headerName: 'Order', field: 'displayOrder', width: 100, sort: 'asc' },
    { headerName: 'Name', field: 'name', flex: 1, minWidth: 180 },
    {
      headerName: 'Products',
      colId: 'products',
      width: 120,
      valueGetter: (p) => this.productCounts().get(p.data?.name ?? '') ?? 0,
    },
    { headerName: 'Active', field: 'active', width: 100, editable: true, cellDataType: 'boolean' },
    {
      headerName: 'Actions',
      colId: 'actions',
      width: 150,
      sortable: false,
      filter: false,
      pinned: pinRightOnWideScreens(),
      cellRenderer: actionButtons<Brand>(
        (b) => this.open(b),
        (b) => void this.remove(b),
      ),
    },
  ];

  open(brand: Brand | null): void {
    const ref = this.offcanvas.open(BrandForm, {
      position: 'end',
      panelClass: 'smp-offcanvas-lg',
      backdrop: 'static',
      ariaLabelledBy: 'brand-form-title',
    });
    (ref.componentInstance as BrandForm).brand = brand;
  }

  onActiveChanged(event: CellValueChangedEvent<Brand>): void {
    this.store.saveDraft(
      'brands',
      this.store
        .brands()
        .map((b) => (b.id === event.data.id ? { ...b, active: !!event.newValue } : b)),
    );
    void this.alerts.toast(
      `${event.data.name} ${event.newValue ? 'shown' : 'hidden'} on the website`,
    );
  }

  async remove(brand: Brand): Promise<void> {
    const used = this.productCounts().get(brand.name) ?? 0;
    const text = used
      ? `${used} product(s) use this brand. They keep the name, but the brand disappears from the brand list.`
      : 'The brand will be removed from the list.';
    if (!(await this.alerts.confirmDelete(`Delete ${brand.name}?`, text))) return;
    this.store.saveDraft(
      'brands',
      this.store.brands().filter((b) => b.id !== brand.id),
    );
    void this.alerts.toast('Brand deleted');
  }
}

function logoOrName(p: ICellRendererParams<Brand>): HTMLElement {
  if (p.data?.logo) {
    const img = document.createElement('img');
    img.src = assetUrl(p.data.logo);
    img.alt = p.data.name;
    img.style.cssText = 'max-height:36px;max-width:96px;margin-top:12px';
    return img;
  }
  const span = document.createElement('span');
  span.className = 'badge text-bg-light border';
  span.textContent = 'No logo';
  return span;
}
