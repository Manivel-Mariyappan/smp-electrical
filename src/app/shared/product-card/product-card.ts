import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { OrderList } from '../../core/services/order-list';
import { enquiryMessages } from '../../core/services/whatsapp.service';
import { UNIT_LABELS, discountPercent, formatInr } from '../../core/utils/price';
import { assetUrl } from '../../core/utils/url';
import { Icon } from '../icons';
import { WhatsappButton } from '../whatsapp-button';

@Component({
  selector: 'app-product-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon, WhatsappButton],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  readonly orderList = inject(OrderList);
  readonly product = input.required<Product>();

  readonly inList = computed(() => this.orderList.quantityOf(this.product().code));
  readonly image = computed(() => assetUrl(this.product().images[0] ?? 'demo/categories/box.svg'));
  readonly discount = computed(() => discountPercent(this.product().mrp, this.product().price));
  readonly price = computed(() => {
    const p = this.product().price;
    return p ? formatInr(p) : null;
  });
  readonly mrp = computed(() => {
    const m = this.product().mrp;
    return m && this.discount() ? formatInr(m) : null;
  });
  readonly unit = computed(() => UNIT_LABELS[this.product().unit] ?? '');
  readonly outOfStock = computed(() => this.product().stockStatus === 'Out of stock');
  readonly message = computed(() => enquiryMessages.product(this.product()));
}
