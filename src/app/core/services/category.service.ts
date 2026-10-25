import { Injectable, computed, inject } from '@angular/core';
import { Category } from '../models';
import { assetUrl } from '../utils/url';
import { ContentStore } from './content-store';

export interface CategoryGroup {
  group: Category;
  children: Category[];
}

const byOrder = (a: Category, b: Category) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name);

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly store = inject(ContentStore);

  // Active categories only. A category inside a hidden group is hidden too.
  readonly all = computed(() => {
    const items = this.store.categories();
    const hidden = new Set(items.filter((c) => !c.active).map((c) => c.id));
    return items.filter((c) => c.active && !hidden.has(c.parentId ?? '')).sort(byOrder);
  });

  private readonly bySlugMap = computed(() => new Map(this.all().map((c) => [c.slug, c])));
  private readonly byIdMap = computed(() => new Map(this.all().map((c) => [c.id, c])));

  // Groups with their categories. A top-level category without children is shown on its own.
  readonly groups = computed<CategoryGroup[]>(() => {
    const ids = this.byIdMap();
    const top = this.all().filter((c) => !c.parentId || !ids.has(c.parentId));
    return top.map((group) => ({
      group,
      children: this.all().filter((c) => c.parentId === group.id),
    }));
  });

  // Display order is per department, so walk the departments in order.
  readonly featured = computed(() =>
    this.groups()
      .flatMap((g) => [g.group, ...g.children])
      .filter((c) => c.showInMenu),
  );

  // Categories a product can be tagged with (everything except groups that have children).
  readonly leaves = computed(() => {
    const parents = new Set(this.all().map((c) => c.parentId));
    return this.all().filter((c) => !parents.has(c.id));
  });

  // Number of published products per category slug, including a group's categories.
  readonly productCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const p of this.store.products()) {
      if (!p.published || p.deleted) continue;
      const slugs = new Set<string>();
      for (const slug of p.categories) {
        slugs.add(slug);
        const parent = this.parentOf(slug);
        if (parent) slugs.add(parent.slug);
      }
      for (const slug of slugs) counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
    return counts;
  });

  // Groups narrowed to the categories matching the search. A matching group keeps all of its own.
  search(term: string): CategoryGroup[] {
    const t = term.trim().toLowerCase();
    if (!t) return this.groups();
    const matches = (text: string) => text.toLowerCase().includes(t);
    return this.groups()
      .map(({ group, children }) =>
        matches(group.name)
          ? { group, children }
          : { group, children: children.filter((c) => matches(`${c.name} ${c.description}`)) },
      )
      .filter((g) => g.children.length || matches(g.group.name));
  }

  bySlug(slug: string | null | undefined): Category | undefined {
    return slug ? this.bySlugMap().get(slug) : undefined;
  }

  name(slug: string): string {
    return this.bySlug(slug)?.name ?? slug;
  }

  parentOf(slug: string): Category | undefined {
    const parentId = this.bySlug(slug)?.parentId;
    return parentId ? this.byIdMap().get(parentId) : undefined;
  }

  // The slug itself plus, for a group, the slugs of its categories.
  slugsFor(slug: string): string[] {
    const category = this.bySlug(slug);
    if (!category) return [slug];
    const children = this.all().filter((c) => c.parentId === category.id);
    return [slug, ...children.map((c) => c.slug)];
  }

  count(slug: string): number {
    return this.productCounts().get(slug) ?? 0;
  }

  image(category: Category | undefined): string {
    return assetUrl(category?.image || 'demo/categories/box.svg');
  }
}
