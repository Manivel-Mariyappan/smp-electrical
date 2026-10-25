import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentStore } from '../../core/services/content-store';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { Icon } from '../icons';

@Component({
  selector: 'app-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon],
  template: `
    <div class="container bar">
      <span class="hours">
        <app-icon name="clock" [size]="14" />
        {{ hours() }}
      </span>
      <a routerLink="/offers" class="offer">Current offers</a>
      <span class="spacer"></span>
      @if (phone(); as p) {
        <a class="contact" [href]="'tel:' + p">
          <app-icon name="phone" [size]="14" />
          {{ p }}
        </a>
      }
      @if (whatsappHref(); as href) {
        <a class="contact" [href]="href" target="_blank" rel="noopener">
          <app-icon name="whatsapp" [size]="14" />
          Order on WhatsApp
        </a>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      background: var(--dark);
      color: #cbd5e1;
      font-size: 0.8rem;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 1.25rem;
      min-height: 2.25rem;
    }
    a {
      text-decoration: none;
    }
    a:hover {
      color: #fff;
    }
    .hours,
    .contact {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      white-space: nowrap;
    }
    .offer {
      color: var(--amber);
      font-weight: 600;
    }
    .spacer {
      flex: 1;
    }
    @media (max-width: 640px) {
      .hours,
      .contact:first-of-type {
        display: none;
      }
    }
  `,
})
export class TopBar {
  private readonly store = inject(ContentStore);
  private readonly whatsapp = inject(WhatsappService);

  readonly phone = computed(() => this.store.settings()?.phone ?? '');
  readonly whatsappHref = computed(() => this.whatsapp.generalLink());
  readonly hours = computed(() => {
    const first = this.store.settings()?.openingHours[0];
    return first ? `${first.days}: ${first.hours}` : '';
  });
}
