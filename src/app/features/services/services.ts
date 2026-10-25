import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ContentStore } from '../../core/services/content-store';
import { SeoService } from '../../core/services/seo.service';
import { enquiryMessages } from '../../core/services/whatsapp.service';
import { Icon } from '../../shared/icons';
import { QuickEnquiry } from '../../shared/quick-enquiry/quick-enquiry';
import { WhatsappButton } from '../../shared/whatsapp-button';

@Component({
  selector: 'app-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, QuickEnquiry, WhatsappButton],
  template: `
    <div class="container page">
      <header class="head">
        <h1>Our services</h1>
        <p class="lead">Help with installation, repairs, delivery and bulk orders.</p>
      </header>

      <div class="layout">
        <ul class="services">
          @for (s of services(); track s.title) {
            <li>
              <span class="icon"><app-icon [name]="s.icon" [size]="24" /></span>
              <div class="text">
                <h2>{{ s.title }}</h2>
                <p>{{ s.description }}</p>
              </div>
              <app-whatsapp-button
                [message]="serviceMessage(s.title)"
                label="Enquire"
                variant="outline"
                [small]="true"
              />
            </li>
          }
        </ul>
        <app-quick-enquiry heading="Need items for the job?" />
      </div>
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
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
      gap: 1.5rem;
      align-items: start;
    }
    .services {
      display: grid;
      gap: 0.75rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    li {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1.1rem 1.25rem;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: var(--radius);
    }
    .icon {
      width: 3rem;
      height: 3rem;
      flex: none;
      display: grid;
      place-items: center;
      border-radius: var(--radius-sm);
      background: var(--accent-soft);
      color: var(--accent-ink);
    }
    .text {
      flex: 1;
    }
    h2 {
      margin: 0 0 0.2rem;
      font-size: 1.05rem;
    }
    p {
      margin: 0;
      font-size: 0.9rem;
      color: var(--muted);
    }
    @media (max-width: 900px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 560px) {
      li {
        flex-wrap: wrap;
      }
    }
  `,
})
export class Services {
  private readonly store = inject(ContentStore);
  readonly services = computed(() => this.store.settings()?.services ?? []);

  constructor() {
    inject(SeoService).set({
      title: 'Services',
      description:
        'Electrician and plumbing services, home delivery and bulk orders from SMP Electricals & Hardware.',
      path: '/services',
    });
  }

  serviceMessage(title: string): string {
    return enquiryMessages.service(title.toLowerCase());
  }
}
