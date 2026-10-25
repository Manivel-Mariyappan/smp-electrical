import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoryService } from '../../core/services/category.service';
import { ContentStore } from '../../core/services/content-store';
import { SeoService } from '../../core/services/seo.service';
import { Icon } from '../../shared/icons';

@Component({
  selector: 'app-categories',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories {
  readonly categories = inject(CategoryService);
  readonly store = inject(ContentStore);
  readonly term = signal('');

  readonly visibleGroups = computed(() => this.categories.search(this.term()));

  constructor() {
    inject(SeoService).set({
      title: 'All categories',
      description:
        'Every product category at SMP Electricals & Hardware: electrical, lighting, plumbing, tools, hardware and paints.',
      path: '/categories',
    });
  }
}
