import { Injectable, computed, inject } from '@angular/core';
import { Product } from '../models';
import { CategoryService } from './category.service';
import { ContentStore } from './content-store';

export type SortKey = 'newest' | 'name' | 'price-asc' | 'price-desc' | 'discount';

export interface ProductQuery {
  category?: string | null;
  brand?: string | null;
  search?: string | null;
  inStockOnly?: boolean;
  onOfferOnly?: boolean;
  maxPrice?: number | null;
  sort?: SortKey | null;
}

const discountOf = (p: Product) => (p.mrp && p.price && p.price < p.mrp ? 1 - p.price / p.mrp : 0);

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly store = inject(ContentStore);
  private readonly categories = inject(CategoryService);

  readonly state = this.store.state;

  // newest first
  readonly published = computed(() =>
    this.store
      .products()
      .filter((p) => p.published && !p.deleted)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );

  readonly featured = computed(() => this.published().filter((p) => p.isFeatured));
  readonly newArrivals = computed(() => this.published().filter((p) => p.isNew));
  readonly onOffer = computed(() => this.published().filter((p) => p.onOffer));

  // Brands that actually have products, in the order set in the admin.
  readonly activeBrands = computed(() => {
    const used = new Set(this.published().map((p) => p.brand));
    return this.store
      .brands()
      .filter((b) => b.active && used.has(b.name))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  });

  // Active offers whose dates (if set) include today.
  readonly liveOffers = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.store
      .offers()
      .filter(
        (o) =>
          o.active && (!o.startDate || o.startDate <= today) && (!o.endDate || o.endDate >= today),
      );
  });

  bySlug(slug: string): Product | undefined {
    return this.published().find((p) => p.slug === slug);
  }

  byCodes(codes: string[]): Product[] {
    return this.published().filter((p) => codes.includes(p.code));
  }

  query(q: ProductQuery): Product[] {
    const term = q.search?.trim().toLowerCase();
    const inCategory = q.category ? this.categories.slugsFor(q.category) : null;
    const items = this.published().filter((p) => {
      if (inCategory && !p.categories.some((c) => inCategory.includes(c))) return false;
      if (q.brand && p.brand !== q.brand) return false;
      if (q.inStockOnly && p.stockStatus === 'Out of stock') return false;
      if (q.onOfferOnly && !p.onOffer) return false;
      if (q.maxPrice && (p.price ?? Infinity) > q.maxPrice) return false;
      if (term) {
        const categoryNames = p.categories.map((c) => this.categories.name(c));
        const haystack = [p.name, p.code, p.brand, p.description, ...categoryNames]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });

    switch (q.sort) {
      case 'name':
        return items.sort((a, b) => a.name.localeCompare(b.name));
      case 'price-asc':
        return items.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      case 'price-desc':
        return items.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
      case 'discount':
        return items.sort((a, b) => discountOf(b) - discountOf(a));
      default:
        return items;
    }
  }

  related(product: Product, limit = 4): Product[] {
    return this.published()
      .filter(
        (p) => p.id !== product.id && p.categories.some((c) => product.categories.includes(c)),
      )
      .slice(0, limit);
  }
}
