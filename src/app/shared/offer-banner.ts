import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Offer } from '../core/models';
import { enquiryMessages } from '../core/services/whatsapp.service';
import { Icon } from './icons';
import { WhatsappButton } from './whatsapp-button';

@Component({
  selector: 'app-offer-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, WhatsappButton],
  host: { '[class]': "'banner ' + offer().color" },
  template: `
    <span class="badge-pill">
      <app-icon name="tag" [size]="14" />
      {{ offer().badge }}
    </span>
    <h3>{{ offer().title }}</h3>
    <p>{{ offer().description }}</p>
    @if (offer().endDate; as end) {
      <p class="ends">Offer ends {{ end }}</p>
    }
    <div class="actions">
      @if (showLink()) {
        <a class="btn btn-sm view" routerLink="/offers" [fragment]="offer().id">View products</a>
      }
      <app-whatsapp-button
        [message]="message()"
        label="Ask on WhatsApp"
        variant="light"
        [small]="true"
      />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      padding: 1.5rem;
      border-radius: var(--radius);
      color: #fff;
      min-height: 210px;
    }
    :host(.blue) {
      background: linear-gradient(135deg, #1d4ed8, #1e3a8a);
    }
    :host(.amber) {
      background: linear-gradient(135deg, #f59e0b, #b45309);
    }
    :host(.green) {
      background: linear-gradient(135deg, #16a34a, #14532d);
    }
    :host(.dark) {
      background: linear-gradient(135deg, #1e293b, #0f172a);
    }
    .badge-pill {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.25rem 0.7rem;
      font-size: 0.8rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.18);
      border-radius: 999px;
    }
    :host h3 {
      margin: 0.4rem 0 0;
      font-size: 1.35rem;
      color: #fff;
    }
    p {
      margin: 0;
      opacity: 0.9;
      font-size: 0.92rem;
    }
    .ends {
      font-size: 0.8rem;
      opacity: 0.8;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: auto;
      padding-top: 0.75rem;
    }
    .view {
      background: #fff;
      color: var(--text);
      border-color: #fff;
    }
  `,
})
export class OfferBanner {
  readonly offer = input.required<Offer>();
  readonly showLink = input(true);
  readonly message = computed(() => enquiryMessages.offer(this.offer().title));
}
