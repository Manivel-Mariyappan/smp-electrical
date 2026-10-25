import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { Brand, Category, Offer, Product, ShopSettings } from '../models';

type LoadState = 'loading' | 'ready' | 'error';

const DRAFT_KEYS = {
  products: 'smp.draft.products',
  categories: 'smp.draft.categories',
  brands: 'smp.draft.brands',
  offers: 'smp.draft.offers',
  settings: 'smp.draft.settings',
} as const;
export type DraftKind = keyof typeof DRAFT_KEYS;

interface DraftValues {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  offers: Offer[];
  settings: ShopSettings;
}

function readDraft<K extends DraftKind>(kind: K): DraftValues[K] | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEYS[kind]);
    return raw ? (JSON.parse(raw) as DraftValues[K]) : null;
  } catch {
    return null;
  }
}

// Loads the site content from public/data/*.json.
// Admin edits are saved as drafts in localStorage, so only that browser sees them until the
// downloaded JSON files are deployed.
@Injectable({ providedIn: 'root' })
export class ContentStore {
  private readonly http = inject(HttpClient);

  readonly state = signal<LoadState>('loading');

  private readonly published = {
    products: signal<Product[]>([]),
    categories: signal<Category[]>([]),
    brands: signal<Brand[]>([]),
    offers: signal<Offer[]>([]),
    settings: signal<ShopSettings | null>(null),
  };

  private readonly drafts = signal<{ [K in DraftKind]: DraftValues[K] | null }>({
    products: readDraft('products'),
    categories: readDraft('categories'),
    brands: readDraft('brands'),
    offers: readDraft('offers'),
    settings: readDraft('settings'),
  });

  readonly products = computed(() => this.drafts().products ?? this.published.products());
  readonly categories = computed(() => this.drafts().categories ?? this.published.categories());
  readonly brands = computed(() => this.drafts().brands ?? this.published.brands());
  readonly offers = computed(() => this.drafts().offers ?? this.published.offers());
  readonly settings = computed(() => this.drafts().settings ?? this.published.settings());

  readonly hasDrafts = computed(() => Object.values(this.drafts()).some((d) => d !== null));
  readonly draftKinds = computed(() =>
    (Object.keys(DRAFT_KEYS) as DraftKind[]).filter((k) => this.drafts()[k] !== null),
  );

  private loading?: Promise<void>;

  constructor() {
    void this.load();
  }

  load(): Promise<void> {
    this.loading ??= this.fetchAll().finally(() => (this.loading = undefined));
    return this.loading;
  }

  private async fetchAll(): Promise<void> {
    this.state.set('loading');
    // Skip the cache so newly deployed prices show up straight away.
    const get = <T>(url: string) => firstValueFrom(this.http.get<T>(`${url}?v=${Date.now()}`));
    try {
      const urls = APP_CONFIG.dataUrls;
      const [products, categories, brands, offers, settings] = await Promise.all([
        get<Product[]>(urls.products),
        get<Category[]>(urls.categories),
        get<Brand[]>(urls.brands),
        get<Offer[]>(urls.offers),
        get<ShopSettings>(urls.settings),
      ]);
      this.published.products.set(products);
      this.published.categories.set(categories);
      this.published.brands.set(brands);
      this.published.offers.set(offers);
      this.published.settings.set(settings);
      this.state.set('ready');
    } catch (err) {
      console.error('[content] failed to load site data', err);
      this.state.set('error');
    }
  }

  saveDraft<K extends DraftKind>(kind: K, value: DraftValues[K]): void {
    try {
      localStorage.setItem(DRAFT_KEYS[kind], JSON.stringify(value));
    } catch (err) {
      // Usually the storage quota, when too many photos are uploaded.
      throw new Error(
        'This browser could not store the draft. Uploaded photos may be too large, so add them by path instead.',
        { cause: err },
      );
    }
    this.drafts.update((d) => ({ ...d, [kind]: value }));
  }

  discardDraft(kind: DraftKind): void {
    try {
      localStorage.removeItem(DRAFT_KEYS[kind]);
    } catch {
      /* storage unavailable: nothing to discard */
    }
    this.drafts.update((d) => ({ ...d, [kind]: null }));
  }

  isDraft(kind: DraftKind): boolean {
    return this.drafts()[kind] !== null;
  }
}
