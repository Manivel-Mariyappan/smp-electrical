import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { CategoryService } from '../../core/services/category.service';
import { ContentStore } from '../../core/services/content-store';
import { OrderList } from '../../core/services/order-list';
import { ProductService } from '../../core/services/product.service';
import { SeoService } from '../../core/services/seo.service';
import { WhatsappService, enquiryMessages } from '../../core/services/whatsapp.service';
import { UNIT_LABELS, discountPercent, formatInr } from '../../core/utils/price';
import { assetUrl } from '../../core/utils/url';
import { Icon } from '../../shared/icons';
import { ProductCard } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-product-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, ProductCard],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  private readonly products = inject(ProductService);
  private readonly whatsapp = inject(WhatsappService);
  readonly store = inject(ContentStore);
  readonly orderList = inject(OrderList);
  private readonly categories = inject(CategoryService);

  readonly slug = input.required<string>();

  readonly product = computed(() => this.products.bySlug(this.slug()));
  readonly related = computed(() => {
    const p = this.product();
    return p ? this.products.related(p) : [];
  });

  // back to the first photo and quantity 1 whenever another product opens
  readonly photo = linkedSignal({ source: this.product, computation: () => 0 });
  readonly quantity = linkedSignal({ source: this.product, computation: () => 1 });

  readonly images = computed(() => (this.product()?.images ?? []).map(assetUrl));
  readonly discount = computed(() => {
    const p = this.product();
    return p ? discountPercent(p.mrp, p.price) : null;
  });
  readonly unit = computed(() => UNIT_LABELS[this.product()?.unit ?? ''] ?? '');
  readonly total = computed(() => {
    const price = this.product()?.price;
    return price ? formatInr(price * this.quantity()) : null;
  });
  readonly orderHref = computed(() => {
    const p = this.product();
    return p ? this.whatsapp.link(enquiryMessages.product(p, this.quantity())) : null;
  });
  readonly phone = computed(() => this.store.settings()?.phone ?? '');
  readonly inList = computed(() => {
    const p = this.product();
    return p ? this.orderList.quantityOf(p.code) : 0;
  });
  readonly categoryLinks = computed(() =>
    (this.product()?.categories ?? []).map((slug) => ({ slug, name: this.categories.name(slug) })),
  );
  readonly formatInr = formatInr;

  constructor() {
    const seo = inject(SeoService);
    effect(() => {
      const p = this.product();
      if (!p) {
        if (this.store.state() !== 'loading') {
          seo.set({ title: 'Product not found', description: 'This product is no longer listed.' });
        }
        return;
      }
      seo.set({
        title: `${p.name} (${p.code})`,
        description: `${p.brand} ${p.name}. ${p.description} Order on WhatsApp.`,
        path: `/products/${p.slug}`,
        image: p.images[0],
        type: 'product',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: p.name,
          sku: p.code,
          brand: { '@type': 'Brand', name: p.brand },
          description: p.description,
          image: p.images.map((i) => seo.absolute(i)),
          offers: p.price
            ? {
                '@type': 'Offer',
                priceCurrency: 'INR',
                price: p.price,
                availability:
                  p.stockStatus === 'Out of stock'
                    ? 'https://schema.org/OutOfStock'
                    : 'https://schema.org/InStock',
              }
            : undefined,
        },
      });
    });
  }

  addToList(product: Product): void {
    this.orderList.add(product, this.quantity());
  }

  changeQuantity(by: number): void {
    this.quantity.update((q) => Math.min(999, Math.max(1, q + by)));
  }

  setQuantity(value: string): void {
    const n = Math.floor(Number(value));
    this.quantity.set(Number.isFinite(n) && n > 0 ? Math.min(999, n) : 1);
  }
}
