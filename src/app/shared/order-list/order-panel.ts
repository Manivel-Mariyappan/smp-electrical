import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { OrderList } from '../../core/services/order-list';
import { UNIT_LABELS, formatInr } from '../../core/utils/price';
import { assetUrl } from '../../core/utils/url';
import { Icon } from '../icons';

@Component({
  selector: 'app-order-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Icon],
  templateUrl: './order-panel.html',
  styleUrl: './order-panel.scss',
  host: { '(document:keydown.escape)': 'close()' },
})
export class OrderPanel {
  readonly list = inject(OrderList);
  readonly formatInr = formatInr;
  readonly unitLabels = UNIT_LABELS;

  image(path: string | undefined): string {
    return assetUrl(path ?? 'demo/categories/box.svg');
  }

  close(): void {
    this.list.panelOpen.set(false);
  }

  // The minus button stops at 1. Removing an item is a separate, deliberate click.
  changeQuantity(code: string, current: number, step: number): void {
    this.list.setQuantity(code, Math.max(1, current + step));
  }

  typedQuantity(code: string, value: string): void {
    this.list.setQuantity(code, Math.max(1, Number(value) || 1));
  }
}
