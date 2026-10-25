import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CategoryService } from '../../core/services/category.service';
import { ContentStore } from '../../core/services/content-store';
import { ProductService } from '../../core/services/product.service';
import { SeoService } from '../../core/services/seo.service';
import { enquiryMessages } from '../../core/services/whatsapp.service';
import { assetUrl } from '../../core/utils/url';
import { Icon } from '../../shared/icons';
import { OfferBanner } from '../../shared/offer-banner';
import { ProductCard } from '../../shared/product-card/product-card';
import { QuickEnquiry } from '../../shared/quick-enquiry/quick-enquiry';
import { WhatsappButton } from '../../shared/whatsapp-button';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, OfferBanner, ProductCard, QuickEnquiry, WhatsappButton],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly store = inject(ContentStore);
  private readonly products = inject(ProductService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);

  readonly settings = this.store.settings;
  readonly categories = inject(CategoryService);
  readonly assetUrl = assetUrl;
  readonly messages = enquiryMessages;

  readonly offers = computed(() => this.products.liveOffers().slice(0, 3));
  readonly deals = computed(() => this.products.onOffer().slice(0, 8));
  readonly newArrivals = computed(() => this.products.newArrivals().slice(0, 8));
  readonly brands = this.products.activeBrands;
  readonly services = computed(() => this.settings()?.services ?? []);
  readonly productCount = computed(() => this.products.published().length);
  // Featured categories, or the departments when none are featured. The last tile is "View all".
  readonly homeCategories = computed(() => {
    const featured = this.categories.featured();
    const list = featured.length ? featured : this.categories.groups().map((g) => g.group);
    return list.slice(0, 11);
  });

  readonly fullAddress = computed(() => {
    const s = this.settings();
    return s
      ? [s.addressLine1, s.addressLine2, s.city, s.state, s.postalCode].filter(Boolean).join(', ')
      : '';
  });
  private readonly mapsQuery = computed(() =>
    encodeURIComponent(this.settings()?.mapsQuery || this.fullAddress()),
  );
  // Safe to trust: the query is URI-encoded, so it can't change the host or path.
  readonly mapUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.google.com/maps?q=${this.mapsQuery()}&output=embed`,
    ),
  );
  readonly directionsUrl = computed(
    () => `https://www.google.com/maps/dir/?api=1&destination=${this.mapsQuery()}`,
  );

  readonly reasons = [
    {
      icon: 'box' as const,
      title: 'Wide range',
      text: 'Electrical, plumbing, tools and hardware in one shop.',
    },
    {
      icon: 'tag' as const,
      title: 'Prices shown upfront',
      text: 'See the MRP and our price before you order.',
    },
    {
      icon: 'whatsapp' as const,
      title: 'Order on WhatsApp',
      text: 'Send your list and we will confirm the total.',
    },
    {
      icon: 'tool' as const,
      title: 'Expert advice',
      text: 'Ask us which wire, MCB or fitting suits your job.',
    },
  ];

  constructor() {
    inject(SeoService).set({
      title: 'SMP Electricals & Hardware',
      description:
        'Wires, switches, lighting, fans, MCBs, plumbing, tools and hardware. Check prices, see offers and order on WhatsApp.',
      path: '/',
    });
  }

  search(term: string): void {
    const q = term.trim();
    void this.router.navigate(['/products'], { queryParams: q ? { q } : {} });
  }
}
