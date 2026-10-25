import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CategoryService } from '../../core/services/category.service';
import { ContentStore } from '../../core/services/content-store';
import { ProductService, SortKey } from '../../core/services/product.service';
import { SeoService } from '../../core/services/seo.service';
import { enquiryMessages } from '../../core/services/whatsapp.service';
import { Icon } from '../../shared/icons';
import { ProductCard } from '../../shared/product-card/product-card';
import { WhatsappButton } from '../../shared/whatsapp-button';

const PRICE_RANGES = [
  { label: 'Under ₹250', max: 250 },
  { label: 'Under ₹1,000', max: 1000 },
  { label: 'Under ₹2,500', max: 2500 },
  { label: 'Under ₹5,000', max: 5000 },
];

@Component({
  selector: 'app-products',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, ProductCard, WhatsappButton],
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class Products {
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);
  readonly store = inject(ContentStore);

  // Query params, bound by withComponentInputBinding().
  readonly category = input<string>();
  readonly brand = input<string>();
  readonly q = input<string>();
  readonly sort = input<string>();
  readonly max = input<string>();
  readonly stock = input<string>();
  readonly offers = input<string>();

  readonly categories = inject(CategoryService);
  readonly categoryTerm = signal('');
  readonly categoryGroups = computed(() => this.categories.search(this.categoryTerm()));
  readonly brands = this.productService.activeBrands;
  readonly priceRanges = PRICE_RANGES;
  readonly sorts: { key: SortKey; label: string }[] = [
    { key: 'newest', label: 'Newest first' },
    { key: 'price-asc', label: 'Price: low to high' },
    { key: 'price-desc', label: 'Price: high to low' },
    { key: 'discount', label: 'Biggest discount' },
    { key: 'name', label: 'Name (A to Z)' },
  ];

  readonly current = computed(() => this.categories.bySlug(this.category()));
  readonly parent = computed(() => {
    const c = this.current();
    return c ? this.categories.parentOf(c.slug) : undefined;
  });
  readonly title = computed(() => {
    if (this.current()) return this.current()!.name;
    if (this.brand()) return `${this.brand()} products`;
    if (this.offers()) return 'Deals & offers';
    return 'All products';
  });

  readonly results = computed(() =>
    this.productService.query({
      category: this.current()?.slug ?? null,
      brand: this.brand() ?? null,
      search: this.q() ?? null,
      maxPrice: this.max() ? Number(this.max()) : null,
      inStockOnly: !!this.stock(),
      onOfferOnly: !!this.offers(),
      sort: (this.sort() as SortKey | undefined) ?? 'newest',
    }),
  );

  readonly hasFilters = computed(
    () =>
      !!(
        this.category() ||
        this.brand() ||
        this.q() ||
        this.max() ||
        this.stock() ||
        this.offers()
      ),
  );

  readonly enquiryMessage = computed(() =>
    enquiryMessages.list(`- ${this.q() || this.title()} (please suggest options)`),
  );

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const c = this.current();
      seo.set({
        title: c ? c.metaTitle || c.name : 'Products',
        description: c
          ? c.metaDescription ||
            `${c.name} at SMP Electricals & Hardware: ${c.description.toLowerCase()}. Check prices and order on WhatsApp.`
          : 'Browse wires, switches, lighting, fans, MCBs, plumbing, tools and hardware with prices.',
        path: '/products',
      });
    });
  }

  setFilter(params: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  onSearch(value: string): void {
    this.setFilter({ q: value.trim() || null });
  }

  clearFilters(): void {
    void this.router.navigate(['/products'], { replaceUrl: true });
  }
}
