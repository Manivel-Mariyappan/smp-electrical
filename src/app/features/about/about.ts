import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoryService } from '../../core/services/category.service';
import { ContentStore } from '../../core/services/content-store';
import { ProductService } from '../../core/services/product.service';
import { SeoService } from '../../core/services/seo.service';
import { enquiryMessages } from '../../core/services/whatsapp.service';
import { Icon } from '../../shared/icons';
import { WhatsappButton } from '../../shared/whatsapp-button';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, WhatsappButton],
  template: `
    <div class="container page">
      <header class="intro">
        <h1>About {{ settings()?.shopName ?? 'SMP Electricals & Hardware' }}</h1>
        <p class="lead">
          A local shop for electrical, plumbing and hardware supplies. Homeowners, electricians,
          plumbers and contractors come to us for the right part at a fair price.
        </p>
        <!-- TODO: add the year the shop started and the owner's story -->
      </header>

      <section class="numbers">
        <div>
          <strong>{{ categoryCount() }}</strong>
          <span>product categories</span>
        </div>
        <div>
          <strong>{{ brandCount() }}</strong>
          <span>brands in stock</span>
        </div>
        <div>
          <strong>{{ productCount() }}+</strong>
          <span>products listed online</span>
        </div>
      </section>

      <section class="values">
        @for (v of values; track v.title) {
          <div class="value">
            <span class="icon"><app-icon [name]="v.icon" [size]="22" /></span>
            <h2>{{ v.title }}</h2>
            <p>{{ v.text }}</p>
          </div>
        }
      </section>

      <section class="cta card">
        <div>
          <h2>Can't find what you need?</h2>
          <p>We stock much more than we list online. Ask us and we will check.</p>
        </div>
        <div class="buttons">
          <a class="btn btn-outline" routerLink="/contact">Contact & directions</a>
          <app-whatsapp-button [message]="message()" label="Ask on WhatsApp" />
        </div>
      </section>
    </div>
  `,
  styles: `
    .page {
      padding-block: 1.5rem 3rem;
    }
    .intro {
      max-width: 46rem;
      margin-bottom: 2rem;
    }
    .intro h1 {
      margin-bottom: 0.5rem;
    }
    .numbers {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .numbers div {
      padding: 1.25rem;
      background: var(--accent-soft);
      border-radius: var(--radius);
    }
    .numbers strong {
      display: block;
      font-family: var(--font-head);
      font-size: 2rem;
      color: var(--accent-ink);
    }
    .numbers span {
      color: var(--text-2);
    }
    .values {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .value {
      padding: 1.25rem;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: var(--radius);
    }
    .value h2 {
      margin: 0.75rem 0 0.3rem;
      font-size: 1.05rem;
    }
    .value p {
      margin: 0;
      font-size: 0.9rem;
      color: var(--muted);
    }
    .icon {
      width: 2.6rem;
      height: 2.6rem;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--accent-soft);
      color: var(--accent-ink);
    }
    .cta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.5rem;
    }
    .cta h2 {
      margin-bottom: 0.25rem;
    }
    .cta p {
      margin: 0;
      color: var(--muted);
    }
    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    @media (max-width: 900px) {
      .values {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 560px) {
      .numbers,
      .values {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class About {
  private readonly store = inject(ContentStore);
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);

  readonly settings = this.store.settings;
  readonly categoryCount = computed(() => this.categoryService.all().length);
  readonly brandCount = computed(() => this.products.activeBrands().length);
  readonly productCount = computed(() => this.products.published().length);
  readonly message = computed(() =>
    enquiryMessages.general(this.settings()?.shopName ?? 'SMP Electricals'),
  );

  readonly values = [
    {
      icon: 'check' as const,
      title: 'Branded products',
      text: 'Items from known brands, with a bill for every purchase.',
    },
    {
      icon: 'tag' as const,
      title: 'Fair prices',
      text: 'MRP and our price shown clearly, with offers on popular items.',
    },
    {
      icon: 'tool' as const,
      title: 'Practical advice',
      text: 'Tell us the job and we will suggest the right wire, MCB or fitting.',
    },
    {
      icon: 'truck' as const,
      title: 'Delivery',
      text: 'Order on WhatsApp and get items delivered to your home or site.',
    },
  ];

  constructor() {
    inject(SeoService).set({
      title: 'About Us',
      description:
        'SMP Electricals & Hardware: electrical, plumbing and hardware supplies for homes, electricians and contractors.',
      path: '/about',
    });
  }
}
