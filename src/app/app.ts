import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ContentStore } from './core/services/content-store';
import { SeoService } from './core/services/seo.service';
import { OrderPanel } from './shared/order-list/order-panel';
import { SiteFooter } from './shared/layout/site-footer';
import { SiteHeader } from './shared/layout/site-header';
import { TopBar } from './shared/layout/top-bar';
import { WhatsappFab } from './shared/layout/whatsapp-fab';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, SiteHeader, SiteFooter, WhatsappFab, TopBar, OrderPanel],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly store = inject(ContentStore);
  // The admin has its own layout, so hide the website header/footer there.
  readonly isAdmin = signal(location.pathname.startsWith('/admin'));

  constructor() {
    const router = inject(Router);
    const seo = inject(SeoService);
    const doc = inject(DOCUMENT);

    router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.isAdmin.set(e.urlAfterRedirects.startsWith('/admin'));
        // Remove the admin's Bootstrap CSS (see admin/core/admin-styles.ts).
        if (!this.isAdmin()) {
          doc.documentElement.classList.remove('smp-admin');
          doc.getElementById('smp-admin-css')?.remove();
        }
      });

    effect(() => {
      const settings = this.store.settings();
      if (settings) seo.setBusiness(settings);
    });
  }
}
