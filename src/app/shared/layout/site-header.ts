import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { CategoryService } from '../../core/services/category.service';
import { OrderList } from '../../core/services/order-list';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { Icon } from '../icons';
import { CategoryMenu } from './category-menu';

@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, Icon, CategoryMenu],
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
  host: {
    '[class.scrolled]': 'scrolled()',
    '[class.menu-open]': 'menuOpen()',
    '(window:scroll)': 'onScroll()',
    '(document:keydown.escape)': 'closeMenus()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class SiteHeader {
  private readonly whatsapp = inject(WhatsappService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly orderList = inject(OrderList);
  readonly featured = inject(CategoryService).featured;

  readonly menuOpen = signal(false);
  readonly catsOpen = signal(false);
  readonly scrolled = signal(false);
  readonly enquireHref = computed(() => this.whatsapp.generalLink());

  readonly links = [
    { path: '/products', label: 'All Products' },
    { path: '/offers', label: 'Offers' },
    { path: '/services', label: 'Services' },
    { path: '/about', label: 'About' },
    { path: '/contact', label: 'Contact' },
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeMenus());
  }

  onScroll(): void {
    this.scrolled.set(window.scrollY > 8);
  }

  toggle(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenus(): void {
    this.menuOpen.set(false);
    this.catsOpen.set(false);
  }

  // Clicking anywhere outside the header closes the categories drop-down.
  onDocumentClick(event: MouseEvent): void {
    if (this.catsOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.catsOpen.set(false);
    }
  }

  search(term: string): void {
    const q = term.trim();
    void this.router.navigate(['/products'], { queryParams: q ? { q } : {} });
  }
}
