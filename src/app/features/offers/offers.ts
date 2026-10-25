import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Offer } from '../../core/models';
import { ContentStore } from '../../core/services/content-store';
import { ProductService } from '../../core/services/product.service';
import { SeoService } from '../../core/services/seo.service';
import { OfferBanner } from '../../shared/offer-banner';
import { ProductCard } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-offers',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, OfferBanner, ProductCard],
  template: `
    <div class="container page">
      <header class="head">
        <h1>Offers & deals</h1>
        <p class="lead">Current offers at the shop. Prices are valid while stock lasts.</p>
      </header>

      @if (store.state() === 'loading') {
        <div class="skeleton" style="height: 220px"></div>
      } @else {
        @for (offer of offers(); track offer.id) {
          <section class="offer" [id]="offer.id">
            <app-offer-banner [offer]="offer" [showLink]="false" />
            @if (productsFor(offer); as items) {
              @if (items.length) {
                <div class="grid">
                  @for (p of items; track p.id) {
                    <app-product-card [product]="p" />
                  }
                </div>
              }
            }
          </section>
        } @empty {
          <div class="state-box">
            <h3>No offers running right now</h3>
            <p>Check back soon, or browse all products.</p>
            <a class="btn btn-primary" routerLink="/products">Browse products</a>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .page {
      padding-block: 1.5rem 3rem;
    }
    .head {
      margin-bottom: 1.5rem;
    }
    .head h1 {
      margin-bottom: 0.25rem;
    }
    .head .lead {
      margin: 0;
      color: var(--muted);
    }
    .offer {
      display: grid;
      grid-template-columns: 320px minmax(0, 1fr);
      gap: 1rem;
      align-items: start;
      margin-bottom: 2.5rem;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }
    @media (max-width: 1000px) {
      .offer {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 700px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.6rem;
      }
    }
  `,
})
export class Offers {
  readonly store = inject(ContentStore);
  private readonly products = inject(ProductService);

  readonly offers = this.products.liveOffers;

  constructor() {
    inject(SeoService).set({
      title: 'Offers & Deals',
      description: 'Current offers on electrical items, lighting, tools and hardware at SMP.',
      path: '/offers',
    });
  }

  productsFor(offer: Offer) {
    return this.products.byCodes(offer.productCodes);
  }
}
