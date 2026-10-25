import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AgGridAngular } from 'ag-grid-angular';
import { CellValueChangedEvent, ColDef } from 'ag-grid-community';
import { Offer } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { AdminAlerts } from '../../core/alerts.service';
import {
  actionButtons,
  adminGridTheme,
  badge,
  formatDate,
  pinRightOnWideScreens,
} from '../../shared/grid';
import { OfferForm } from './offer-form';

@Component({
  selector: 'app-offers-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgGridAngular],
  template: `
    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white d-flex align-items-center gap-2 py-3">
        <span class="small text-body-secondary">
          Active offers appear on the home page and the Offers page.
        </span>
        <button type="button" class="btn btn-sm btn-primary ms-auto" (click)="open(null)">
          + Add offer
        </button>
      </div>
      <ag-grid-angular
        style="display: block; height: calc(100vh - 230px); min-height: 400px"
        [theme]="theme"
        [rowData]="store.offers()"
        [columnDefs]="columns"
        [defaultColDef]="{
          sortable: true,
          filter: true,
          resizable: true,
          suppressHeaderMenuButton: true,
        }"
        [getRowId]="getRowId"
        [rowHeight]="56"
        overlayNoRowsTemplate="No offers yet"
        (cellValueChanged)="onActiveChanged($event)"
      />
    </div>
  `,
})
export class OffersPage {
  readonly store = inject(ContentStore);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly alerts = inject(AdminAlerts);

  readonly theme = adminGridTheme;
  readonly getRowId = (p: { data: Offer }) => p.data.id;

  readonly columns: ColDef<Offer>[] = [
    { headerName: 'Title', field: 'title', flex: 1.4, minWidth: 180 },
    { headerName: 'Badge', field: 'badge', width: 150 },
    {
      headerName: 'Colour',
      field: 'color',
      width: 110,
      cellRenderer: badge({ blue: 'primary', amber: 'warning', green: 'success', dark: 'dark' }),
    },
    {
      headerName: 'Products',
      colId: 'products',
      width: 110,
      valueGetter: (p) => p.data?.productCodes.length ?? 0,
    },
    {
      headerName: 'Starts',
      field: 'startDate',
      width: 130,
      valueFormatter: (p) => formatDate(p.value as string) || '—',
    },
    {
      headerName: 'Ends',
      field: 'endDate',
      width: 130,
      valueFormatter: (p) => formatDate(p.value as string) || '—',
    },
    { headerName: 'Active', field: 'active', width: 100, editable: true, cellDataType: 'boolean' },
    {
      headerName: 'Actions',
      colId: 'actions',
      width: 150,
      sortable: false,
      filter: false,
      pinned: pinRightOnWideScreens(),
      cellRenderer: actionButtons<Offer>(
        (o) => this.open(o),
        (o) => void this.remove(o),
      ),
    },
  ];

  open(offer: Offer | null): void {
    const ref = this.offcanvas.open(OfferForm, {
      position: 'end',
      panelClass: 'smp-offcanvas-lg',
      backdrop: 'static',
      ariaLabelledBy: 'offer-form-title',
    });
    (ref.componentInstance as OfferForm).offer = offer;
  }

  onActiveChanged(event: CellValueChangedEvent<Offer>): void {
    this.store.saveDraft(
      'offers',
      this.store
        .offers()
        .map((o) => (o.id === event.data.id ? { ...o, active: !!event.newValue } : o)),
    );
    void this.alerts.toast(
      `${event.data.title} ${event.newValue ? 'switched on' : 'switched off'}`,
    );
  }

  async remove(offer: Offer): Promise<void> {
    if (
      !(await this.alerts.confirmDelete(
        `Delete ${offer.title}?`,
        'The offer banner will be removed.',
      ))
    )
      return;
    this.store.saveDraft(
      'offers',
      this.store.offers().filter((o) => o.id !== offer.id),
    );
    void this.alerts.toast('Offer deleted');
  }
}
