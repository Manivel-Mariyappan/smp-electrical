import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectComponent } from '@ng-select/ng-select';
import { Product, StockStatus, Unit } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { UNIT_LABELS, discountPercent, formatInr } from '../../../app/core/utils/price';
import { assetUrl, slugify } from '../../../app/core/utils/url';
import { categoryOptions } from '../../core/category-options';
import { AdminAlerts } from '../../core/alerts.service';
import { resizeToWebp } from '../../core/image-resize';
import { NumbersOnlyDirective } from '../../core/numbers-only.directive';
import { AdminCard } from '../../shared/admin-card';

// Numbers-only inputs give us text; empty means "not entered".
const toNumber = (v: string | number | null | undefined): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

@Component({
  selector: 'app-product-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NgSelectComponent, NumbersOnlyDirective, AdminCard],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
})
export class ProductForm implements OnInit {
  private readonly store = inject(ContentStore);
  private readonly fb = inject(FormBuilder);
  private readonly alerts = inject(AdminAlerts);
  readonly offcanvas = inject(NgbActiveOffcanvas);

  // null when adding a new product
  product: Product | null = null;

  readonly categories = computed(() => categoryOptions(this.store.categories()));
  readonly brands = computed(() => this.store.brands().map((b) => b.name));
  readonly units = (Object.keys(UNIT_LABELS) as Unit[]).map((value) => ({
    value,
    label: UNIT_LABELS[value],
  }));
  readonly stockStatuses: StockStatus[] = ['In stock', 'Low stock', 'Out of stock', 'On order'];
  readonly assetUrl = assetUrl;
  readonly formatInr = formatInr;

  readonly images = signal<string[]>([]);
  readonly uploading = signal(false);
  readonly submitted = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]+$/)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    description: ['', Validators.maxLength(800)],
    categories: this.fb.nonNullable.control<string[]>([], Validators.required),
    brand: this.fb.control<string | null>(null, Validators.required),
    mrp: this.fb.control<string | number | null>(null),
    price: this.fb.control<string | number | null>(null),
    unit: this.fb.nonNullable.control<Unit>('piece'),
    specs: this.fb.array<ReturnType<ProductForm['specRow']>>([]),
    stockStatus: this.fb.nonNullable.control<StockStatus>('In stock'),
    quantity: this.fb.control<string | number | null>(null),
    published: [true],
    isNew: [true],
    isFeatured: [false],
    onOffer: [false],
    demo: [false],
  });

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly discount = computed(() =>
    discountPercent(toNumber(this.value().mrp), toNumber(this.value().price)),
  );
  readonly priceAboveMrp = computed(() => {
    const mrp = toNumber(this.value().mrp);
    const price = toNumber(this.value().price);
    return mrp !== null && price !== null && price > mrp;
  });
  readonly preview = computed(() => {
    const v = this.value();
    const price = toNumber(v.price);
    return {
      name: v.name || 'Product name',
      brand: v.brand || 'Brand',
      price: price ? formatInr(price) : 'Ask for price',
      mrp: this.discount() ? formatInr(toNumber(v.mrp)!) : null,
      unit: UNIT_LABELS[v.unit ?? 'piece'],
      image: this.images()[0] ? assetUrl(this.images()[0]) : null,
    };
  });

  private specRow(label = '', value = '') {
    return this.fb.nonNullable.group({ label: [label], value: [value] });
  }

  ngOnInit(): void {
    const p = this.product;
    if (p) {
      this.form.patchValue({ ...p, categories: [...p.categories] });
      p.specs.forEach((s) => this.form.controls.specs.push(this.specRow(s.label, s.value)));
      this.images.set([...p.images]);
    } else {
      // A couple of empty rows to show how specifications work.
      this.addSpec();
      this.addSpec();
    }
    // Fill the slug from the name until the user edits it.
    this.form.controls.name.valueChanges.subscribe((name) => {
      if (!p && !this.form.controls.slug.dirty) this.form.controls.slug.setValue(slugify(name));
    });
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  addSpec(): void {
    this.form.controls.specs.push(this.specRow());
  }

  removeSpec(index: number): void {
    this.form.controls.specs.removeAt(index);
  }

  // Lets the brand dropdown accept a new brand name typed by the user.
  readonly addBrand = (name: string) => name.trim();

  async upload(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    this.uploading.set(true);
    try {
      const urls = await Promise.all(files.map((f) => resizeToWebp(f)));
      this.images.update((list) => [...list, ...urls]);
    } catch (err) {
      console.error(err);
      void this.alerts.error(
        'Image not added',
        'Could not read one of the images. Try a JPG, PNG or WebP file.',
      );
    } finally {
      this.uploading.set(false);
      input.value = '';
    }
  }

  addImagePath(input: HTMLInputElement): void {
    const path = input.value.trim().replace(/^\/+/, '');
    if (path) this.images.update((list) => [...list, path]);
    input.value = '';
  }

  moveImage(i: number, delta: number): void {
    this.images.update((list) => {
      const next = [...list];
      [next[i], next[i + delta]] = [next[i + delta], next[i]];
      return next;
    });
  }

  removeImage(i: number): void {
    this.images.update((list) => list.filter((_, idx) => idx !== i));
  }

  async save(): Promise<void> {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      void this.alerts.error(
        'Please check the form',
        'Some required fields are missing or invalid.',
      );
      return;
    }
    const v = this.form.getRawValue();
    const others = this.store.products().filter((p) => p.id !== this.product?.id);
    const code = v.code.trim().toUpperCase();
    if (others.some((p) => p.code.toUpperCase() === code)) {
      void this.alerts.error(
        'Duplicate product code',
        `${code} is already used by another product.`,
      );
      return;
    }
    if (others.some((p) => p.slug === v.slug)) {
      void this.alerts.error(
        'Duplicate web address',
        `"${v.slug}" is already used. Change the URL slug.`,
      );
      return;
    }
    if (this.priceAboveMrp()) {
      const ok = await this.alerts.confirm(
        'Price is above MRP',
        'The selling price is higher than the MRP. Save anyway?',
        'Save anyway',
        'warning',
      );
      if (!ok) return;
    } else if (
      this.product &&
      !(await this.alerts.confirm('Update this product?', `${v.name} (${code})`))
    ) {
      return;
    }

    const product: Product = {
      id: this.product?.id ?? `${slugify(code)}-${Date.now().toString(36)}`,
      slug: v.slug,
      code,
      name: v.name.trim(),
      description: v.description.trim(),
      categories: v.categories,
      brand: (v.brand ?? '').trim(),
      mrp: toNumber(v.mrp),
      price: toNumber(v.price),
      unit: v.unit,
      specs: v.specs
        .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
        .filter((s) => s.label && s.value),
      images: this.images(),
      stockStatus: v.stockStatus,
      quantity: toNumber(v.quantity),
      isNew: v.isNew,
      isFeatured: v.isFeatured,
      onOffer: v.onOffer,
      published: v.published,
      demo: v.demo,
      deleted: this.product?.deleted,
      deletedAt: this.product?.deletedAt,
      createdAt: this.product?.createdAt ?? new Date().toISOString().slice(0, 10),
    };

    // A new brand typed in the form is added to the brand list too.
    this.ensureBrand(product.brand);

    const list = this.product
      ? this.store.products().map((p) => (p.id === product.id ? product : p))
      : [product, ...this.store.products()];
    try {
      this.store.saveDraft('products', list);
    } catch (err) {
      void this.alerts.error('Could not save', (err as Error).message);
      return;
    }
    this.offcanvas.close(product);
    void this.alerts.success(
      this.product ? 'Product updated' : 'Product added',
      `${product.name} (${product.code})`,
    );
  }

  private ensureBrand(name: string): void {
    const brands = this.store.brands();
    if (!name || brands.some((b) => b.name.toLowerCase() === name.toLowerCase())) return;
    this.store.saveDraft('brands', [
      ...brands,
      {
        id: `brand-${slugify(name)}`,
        name,
        slug: slugify(name),
        logo: '',
        active: true,
        displayOrder: brands.length + 1,
      },
    ]);
  }
}
