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
import { NgbActiveOffcanvas, NgbDateStruct, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectComponent } from '@ng-select/ng-select';
import { Offer, OfferColor } from '../../../app/core/models';
import { ContentStore } from '../../../app/core/services/content-store';
import { slugify } from '../../../app/core/utils/url';
import { OfferBanner } from '../../../app/shared/offer-banner';
import { AdminAlerts } from '../../core/alerts.service';
import { AdminCard } from '../../shared/admin-card';

// Offers store dates as yyyy-mm-dd; the date picker works with {year, month, day}.
const toStruct = (iso: string | null): NgbDateStruct | null => {
  if (!iso) return null;
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
};
const fromStruct = (s: NgbDateStruct | null): string | null =>
  s ? `${s.year}-${String(s.month).padStart(2, '0')}-${String(s.day).padStart(2, '0')}` : null;

@Component({
  selector: 'app-offer-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NgSelectComponent, NgbInputDatepicker, AdminCard, OfferBanner],
  templateUrl: './offer-form.html',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
  `,
})
export class OfferForm implements OnInit {
  private readonly store = inject(ContentStore);
  private readonly fb = inject(FormBuilder);
  private readonly alerts = inject(AdminAlerts);
  readonly offcanvas = inject(NgbActiveOffcanvas);

  // null when adding a new offer
  offer: Offer | null = null;

  readonly colors: { value: OfferColor; label: string }[] = [
    { value: 'blue', label: 'Blue' },
    { value: 'amber', label: 'Amber' },
    { value: 'green', label: 'Green' },
    { value: 'dark', label: 'Dark' },
  ];
  readonly products = computed(() =>
    this.store
      .products()
      .filter((p) => !p.deleted)
      .map((p) => ({ code: p.code, label: `${p.code} · ${p.name}` })),
  );
  readonly submitted = signal(false);

  readonly form = this.fb.group({
    title: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(60)]),
    badge: this.fb.nonNullable.control('', Validators.maxLength(30)),
    description: this.fb.nonNullable.control('', Validators.maxLength(200)),
    color: this.fb.nonNullable.control<OfferColor>('blue'),
    productCodes: this.fb.nonNullable.control<string[]>([]),
    startDate: this.fb.control<NgbDateStruct | null>(null),
    endDate: this.fb.control<NgbDateStruct | null>(null),
    active: this.fb.nonNullable.control(true),
  });

  private readonly value = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  // Live preview of the banner as it will look on the website.
  readonly preview = computed<Offer>(() => {
    const v = this.value();
    return {
      id: 'preview',
      title: v.title || 'Offer title',
      badge: v.badge || 'Badge text',
      description: v.description || 'Short description of the offer.',
      color: v.color ?? 'blue',
      productCodes: [],
      startDate: null,
      endDate: fromStruct(v.endDate ?? null),
      active: true,
    };
  });

  ngOnInit(): void {
    const o = this.offer;
    if (o) {
      this.form.patchValue({
        ...o,
        startDate: toStruct(o.startDate),
        endDate: toStruct(o.endDate),
      });
    }
  }

  async save(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) {
      void this.alerts.error('Please check the form', 'The offer title is required.');
      return;
    }
    const v = this.form.getRawValue();
    const start = fromStruct(v.startDate);
    const end = fromStruct(v.endDate);
    if (start && end && end < start) {
      void this.alerts.error('Check the dates', 'The end date is before the start date.');
      return;
    }
    if (this.offer && !(await this.alerts.confirm('Update this offer?', v.title))) return;

    const record: Offer = {
      id: this.offer?.id ?? `offer-${slugify(v.title)}-${Date.now().toString(36)}`,
      title: v.title.trim(),
      badge: v.badge.trim(),
      description: v.description.trim(),
      color: v.color,
      productCodes: v.productCodes,
      startDate: start,
      endDate: end,
      active: v.active,
    };
    const list = this.offer
      ? this.store.offers().map((o) => (o.id === record.id ? record : o))
      : [record, ...this.store.offers()];
    this.store.saveDraft('offers', list);

    // Products in an offer are flagged so they also show under "Deals".
    const codes = new Set(record.productCodes);
    if (codes.size) {
      this.store.saveDraft(
        'products',
        this.store
          .products()
          .map((p) => (codes.has(p.code) && !p.onOffer ? { ...p, onOffer: true } : p)),
      );
    }

    this.offcanvas.close(record);
    void this.alerts.success(this.offer ? 'Offer updated' : 'Offer added', record.title);
  }
}
