import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AgGridAngular } from 'ag-grid-angular';
import { CellValueChangedEvent, ColDef } from 'ag-grid-community';
import { Category } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { AdminAlerts } from '../../core/alerts.service';
import {
  actionButtons,
  adminGridTheme,
  formatDateTime,
  pinRightOnWideScreens,
  thumbnail,
} from '../../shared/grid';
import { CategoryForm } from './category-form';

@Component({
  selector: 'app-categories-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgGridAngular],
  templateUrl: './categories-page.html',
})
export class CategoriesPage {
  readonly store = inject(ContentStore);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly alerts = inject(AdminAlerts);

  readonly theme = adminGridTheme;
  readonly search = signal('');
  readonly department = signal<string | null>(null);
  readonly getRowId = (p: { data: Category }) => p.data.id;

  readonly departments = computed(() => this.store.categories().filter((c) => !c.parentId));
  private readonly names = computed(
    () => new Map(this.store.categories().map((c) => [c.id, c.name])),
  );

  // Products per category slug (deleted products don't count).
  private readonly productCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const p of this.store.products()) {
      if (p.deleted) continue;
      for (const slug of p.categories) counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
    return counts;
  });

  readonly rows = computed(() => {
    const dept = this.department();
    const all = this.store.categories();
    return dept ? all.filter((c) => c.id === dept || c.parentId === dept) : all;
  });

  readonly summary = computed(() => {
    const all = this.store.categories();
    return {
      total: all.length,
      departments: this.departments().length,
      featured: all.filter((c) => c.showInMenu).length,
      hidden: all.filter((c) => !c.active).length,
    };
  });

  readonly columns: ColDef<Category>[] = [
    {
      headerName: '',
      field: 'image',
      cellDataType: false,
      width: 70,
      sortable: false,
      filter: false,
      cellRenderer: thumbnail('round'),
    },
    { headerName: 'Name', field: 'name', flex: 1.5, minWidth: 190 },
    {
      headerName: 'Department',
      colId: 'department',
      width: 190,
      sort: 'asc',
      sortIndex: 0,
      // A department sorts by its own name, so its categories line up right after it.
      valueGetter: (p) =>
        p.data?.parentId ? (this.names().get(p.data.parentId) ?? '') : (p.data?.name ?? ''),
      cellRenderer: (p: { data?: Category; value: string }) =>
        p.data?.parentId ? p.value : '<span class="badge text-bg-dark">Department</span>',
    },
    {
      headerName: 'Order',
      field: 'displayOrder',
      width: 125,
      sort: 'asc',
      sortIndex: 1,
      filter: 'agNumberColumnFilter',
    },
    {
      headerName: 'Products',
      colId: 'products',
      width: 110,
      valueGetter: (p) => this.productCounts().get(p.data?.slug ?? '') ?? 0,
    },
    { headerName: 'Slug', field: 'slug', flex: 1, minWidth: 150 },
    { headerName: 'Active', field: 'active', width: 95, editable: true, cellDataType: 'boolean' },
    {
      headerName: 'Featured',
      field: 'showInMenu',
      width: 110,
      editable: true,
      cellDataType: 'boolean',
    },
    {
      headerName: 'Updated',
      field: 'updatedAt',
      width: 180,
      valueFormatter: (p) => formatDateTime(p.value as string),
    },
    {
      headerName: 'Actions',
      colId: 'actions',
      width: 150,
      sortable: false,
      filter: false,
      pinned: pinRightOnWideScreens(),
      cellRenderer: actionButtons<Category>(
        (c) => this.open(c),
        (c) => void this.remove(c),
      ),
    },
  ];

  open(category: Category | null): void {
    const ref = this.offcanvas.open(CategoryForm, {
      position: 'end',
      panelClass: 'smp-offcanvas-lg',
      backdrop: 'static',
      ariaLabelledBy: 'category-form-title',
    });
    (ref.componentInstance as CategoryForm).category = category;
  }

  // Ticking Active or Featured in the grid saves straight away.
  onCellChanged(event: CellValueChangedEvent<Category>): void {
    const field = event.colDef.field as 'active' | 'showInMenu';
    const value = !!event.newValue;
    this.store.saveDraft(
      'categories',
      this.store.categories().map((c) => (c.id === event.data.id ? { ...c, [field]: value } : c)),
    );
    const messages = {
      active: value ? 'shown on the website' : 'hidden from the website',
      showInMenu: value ? 'featured on the website' : 'no longer featured',
    };
    void this.alerts.toast(`${event.data.name} ${messages[field]}`);
  }

  async remove(category: Category): Promise<void> {
    const children = this.store.categories().filter((c) => c.parentId === category.id);
    const used = this.productCounts().get(category.slug) ?? 0;
    const notes = [
      children.length ? `Its ${children.length} categories become departments of their own.` : '',
      used ? `${used} product(s) use it. They are not deleted; move them to another category.` : '',
    ].filter(Boolean);
    const confirmed = await this.alerts.confirmDelete(
      `Delete ${category.name}?`,
      notes.join(' ') || 'The category will be removed from the website.',
    );
    if (!confirmed) return;
    this.store.saveDraft(
      'categories',
      this.store
        .categories()
        .filter((c) => c.id !== category.id)
        .map((c) => (c.parentId === category.id ? { ...c, parentId: null } : c)),
    );
    void this.alerts.toast('Category deleted');
  }
}
