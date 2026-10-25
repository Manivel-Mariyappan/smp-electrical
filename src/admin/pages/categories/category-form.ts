import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectComponent } from '@ng-select/ng-select';
import { Category } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { assetUrl, slugify } from '../../../app/core/utils/url';
import { AdminAlerts } from '../../core/alerts.service';
import { resizeToWebp } from '../../core/image-resize';
import { newId } from '../../core/local-collection';
import { NumbersOnlyDirective } from '../../core/numbers-only.directive';
import { AdminCard } from '../../shared/admin-card';

@Component({
  selector: 'app-category-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NgSelectComponent, NumbersOnlyDirective, AdminCard],
  templateUrl: './category-form.html',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
  `,
})
export class CategoryForm implements OnInit {
  private readonly store = inject(ContentStore);
  private readonly fb = inject(FormBuilder);
  private readonly alerts = inject(AdminAlerts);
  readonly offcanvas = inject(NgbActiveOffcanvas);
  readonly assetUrl = assetUrl;

  // null when adding a new category
  category: Category | null = null;

  readonly image = signal('');
  readonly submitted = signal(false);

  // Only one level: a department can't go inside another one.
  readonly parents = computed(() =>
    this.store.categories().filter((c) => !c.parentId && c.id !== this.category?.id),
  );
  readonly childCount = computed(
    () => this.store.categories().filter((c) => c.parentId === this.category?.id).length,
  );
  readonly hasChildren = computed(() => !!this.category && this.childCount() > 0);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(80)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    parentId: this.fb.control<string | null>(null),
    displayOrder: this.fb.control<string | number | null>(null),
    description: [''],
    active: [true],
    showInMenu: [false],
    metaTitle: [''],
    metaDescription: [''],
  });

  ngOnInit(): void {
    const c = this.category;
    if (c) {
      this.form.patchValue(c);
      this.image.set(c.image);
    } else {
      this.form.controls.displayOrder.setValue(this.store.categories().length + 1);
    }
    if (this.hasChildren()) this.form.controls.parentId.disable();
    this.form.controls.name.valueChanges.subscribe((name) => {
      if (!c && !this.form.controls.slug.dirty) this.form.controls.slug.setValue(slugify(name));
    });
  }

  invalid(name: 'name' | 'slug'): boolean {
    const ctrl = this.form.controls[name];
    return ctrl.invalid && (ctrl.touched || this.submitted());
  }

  async upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (file) this.image.set(await resizeToWebp(file, 600));
    input.value = '';
  }

  async save(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) {
      void this.alerts.error('Please check the form', 'Category name and URL slug are required.');
      return;
    }
    const v = this.form.getRawValue();
    const others = this.store.categories().filter((c) => c.id !== this.category?.id);
    if (others.some((c) => c.slug === v.slug)) {
      void this.alerts.error(
        'Duplicate URL slug',
        `"${v.slug}" is already used by another category.`,
      );
      return;
    }
    if (this.category && !(await this.alerts.confirm('Update this category?', v.name))) return;

    const record: Category = {
      id: this.category?.id ?? newId('cat'),
      ...v,
      displayOrder: Number(v.displayOrder) || 0,
      image: this.image(),
      updatedAt: new Date().toISOString(),
    };
    this.store.saveDraft(
      'categories',
      this.category
        ? this.store.categories().map((c) => (c.id === record.id ? record : c))
        : [...this.store.categories(), record],
    );

    // Products store category slugs, so a renamed slug has to follow into them.
    const oldSlug = this.category?.slug;
    if (oldSlug && oldSlug !== record.slug) {
      this.store.saveDraft(
        'products',
        this.store
          .products()
          .map((p) =>
            p.categories.includes(oldSlug)
              ? { ...p, categories: p.categories.map((s) => (s === oldSlug ? record.slug : s)) }
              : p,
          ),
      );
    }

    this.offcanvas.close(record);
    void this.alerts.success(this.category ? 'Category updated' : 'Category added', record.name);
  }
}
