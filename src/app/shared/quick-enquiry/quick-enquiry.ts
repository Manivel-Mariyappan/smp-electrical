import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { WhatsappService, enquiryMessages } from '../../core/services/whatsapp.service';
import { Icon } from '../icons';

// Customer types a list of items; we open WhatsApp with that list ready to send.
@Component({
  selector: 'app-quick-enquiry',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Icon],
  templateUrl: './quick-enquiry.html',
  styleUrl: './quick-enquiry.scss',
})
export class QuickEnquiry {
  private readonly whatsapp = inject(WhatsappService);

  readonly heading = input('Need a list of items?');

  readonly items = signal('');
  readonly name = signal('');
  readonly submitted = signal(false);

  readonly configured = this.whatsapp.configured;
  readonly isEmpty = computed(() => this.items().trim().length === 0);

  send(): void {
    this.submitted.set(true);
    if (this.isEmpty()) return;

    const lines = this.items()
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `- ${line}`)
      .join('\n');
    const from = this.name().trim() ? `\n\nName: ${this.name().trim()}` : '';
    const url = this.whatsapp.link(enquiryMessages.list(lines) + from);
    if (url) window.open(url, '_blank', 'noopener');
  }
}
