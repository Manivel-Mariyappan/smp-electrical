import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Brand } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { assetUrl, slugify } from '../../../app/core/utils/url';
import { AdminAlerts } from '../../core/alerts.service';
import { resizeToWebp } from '../../core/image-resize';
import { NumbersOnlyDirective } from '../../core/numbers-only.directive';
import { AdminCard } from '../../shared/admin-card';

@Component({
  selector: 'app-brand-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NumbersOnlyDirective, AdminCard],
  template: `
    <div class="offcanvas-header border-bottom bg-white">
      <h2 class="offcanvas-title h5 mb-0" id="brand-form-title">
        {{ brand ? 'Edit brand' : 'Add brand' }}
      </h2>
      <button
        type="button"
        class="btn-close"
        aria-label="Close"
        (click)="offcanvas.dismiss()"
      ></button>
    </div>

    <form
      class="offcanvas-body bg-body-tertiary"
      [formGroup]="form"
      (ngSubmit)="save()"
      id="brand-form"
      novalidate
    >
      <admin-card heading="Brand details" icon="★" [required]="true">
        <div class="row g-3">
          <div class="col-md-8">
            <label class="form-label" for="b-name">
              Brand name
              <span class="text-danger">*</span>
            </label>
            <input
              id="b-name"
              class="form-control"
              formControlName="name"
              placeholder="Enter brand name"
              [class.is-invalid]="submitted() && form.controls.name.invalid"
            />
            <div class="invalid-feedback">Brand name is required.</div>
          </div>
          <div class="col-md-4">
            <label class="form-label" for="b-order">Display order</label>
            <input
              id="b-order"
              class="form-control"
              type="text"
              formControlName="displayOrder"
              appNumbersOnly
              [decimals]="0"
              placeholder="Enter display order"
            />
          </div>
          <div class="col-12">
            <div class="form-check form-switch">
              <input
                class="form-check-input"
                type="checkbox"
                role="switch"
                id="b-active"
                formControlName="active"
              />
              <label class="form-check-label" for="b-active">Show on the website</label>
            </div>
          </div>
        </div>
      </admin-card>

      <admin-card
        heading="Logo"
        subtitle="Optional. The brand name is shown when there is no logo"
        icon="▣"
      >
        <label card-actions class="btn btn-sm btn-primary mb-0">
          Upload logo
          <input
            #file
            type="file"
            accept="image/png,image/webp,image/jpeg,image/svg+xml"
            hidden
            (change)="upload(file)"
          />
        </label>
        <div class="d-flex align-items-center gap-3">
          <div class="logo-box">
            @if (logo()) {
              <img [src]="assetUrl(logo())" alt="" />
            } @else {
              <span>{{ form.controls.name.value || 'No logo' }}</span>
            }
          </div>
          <input
            class="form-control"
            placeholder="Or enter an image path, e.g. images/brands/voltpro.png"
            [value]="logo().startsWith('data:') ? '' : logo()"
            (change)="logo.set($any($event.target).value.trim())"
          />
        </div>
        @if (logo()) {
          <button
            type="button"
            class="btn btn-link btn-sm px-0 mt-2 text-danger"
            (click)="logo.set('')"
          >
            Remove logo
          </button>
        }
      </admin-card>
    </form>

    <div class="border-top bg-white p-3 d-flex justify-content-end gap-2">
      <button type="button" class="btn btn-outline-secondary" (click)="offcanvas.dismiss()">
        Cancel
      </button>
      <button type="submit" form="brand-form" class="btn btn-primary px-4">
        {{ brand ? 'Update brand' : 'Add brand' }}
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .logo-box {
      width: 140px;
      height: 64px;
      flex: none;
      display: grid;
      place-items: center;
      padding: 0.5rem;
      background: #fff;
      border: 1px dashed #cbd5e1;
      border-radius: 0.5rem;
      font-weight: 700;
      color: #475569;
      text-align: center;
    }
    .logo-box img {
      max-width: 100%;
      max-height: 100%;
    }
  `,
})
export class BrandForm implements OnInit {
  private readonly store = inject(ContentStore);
  private readonly fb = inject(FormBuilder);
  private readonly alerts = inject(AdminAlerts);
  readonly offcanvas = inject(NgbActiveOffcanvas);
  readonly assetUrl = assetUrl;

  // null when adding a new brand
  brand: Brand | null = null;

  readonly logo = signal('');
  readonly submitted = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(60)]],
    displayOrder: this.fb.control<string | number | null>(null),
    active: [true],
  });

  ngOnInit(): void {
    if (this.brand) {
      this.form.patchValue(this.brand);
      this.logo.set(this.brand.logo);
    } else {
      this.form.controls.displayOrder.setValue(this.store.brands().length + 1);
    }
  }

  async upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (file) this.logo.set(await resizeToWebp(file, 400));
    input.value = '';
  }

  async save(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) {
      void this.alerts.error('Please check the form', 'Brand name is required.');
      return;
    }
    const v = this.form.getRawValue();
    const name = v.name.trim();
    const others = this.store.brands().filter((b) => b.id !== this.brand?.id);
    if (others.some((b) => b.name.toLowerCase() === name.toLowerCase())) {
      void this.alerts.error('Duplicate brand', `"${name}" is already in the list.`);
      return;
    }
    if (this.brand && !(await this.alerts.confirm('Update this brand?', name))) return;

    const record: Brand = {
      id: this.brand?.id ?? `brand-${slugify(name)}`,
      name,
      slug: slugify(name),
      logo: this.logo(),
      active: v.active,
      displayOrder: Number(v.displayOrder) || 0,
    };
    let products = this.store.products();
    // Keep products linked when a brand is renamed.
    if (this.brand && this.brand.name !== name) {
      products = products.map((p) => (p.brand === this.brand!.name ? { ...p, brand: name } : p));
      this.store.saveDraft('products', products);
    }
    const list = this.brand
      ? this.store.brands().map((b) => (b.id === record.id ? record : b))
      : [...this.store.brands(), record];
    this.store.saveDraft('brands', list);
    this.offcanvas.close(record);
    void this.alerts.success(this.brand ? 'Brand updated' : 'Brand added', name);
  }
}
