import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CategoryService } from '../../core/services/category.service';
import { Icon } from '../icons';

// The "All categories" drop-down under the header: every group with its categories, plus a
// search box so a long list stays quick to use.
@Component({
  selector: 'app-category-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Icon],
  template: `
    <div class="container inner">
      <div class="top">
        <label class="find">
          <app-icon name="search" [size]="17" />
          <span class="visually-hidden">Find a category</span>
          <input
            #find
            type="search"
            placeholder="Find a category, e.g. pipes, MCB, locks"
            (input)="term.set(find.value)"
            (keydown.enter)="openFirstMatch()"
          />
        </label>
        <a class="see-all" routerLink="/categories" (click)="closed.emit()">
          See all {{ categories.all().length }} categories
        </a>
      </div>

      @if (term().trim()) {
        @if (matches().length) {
          <ul class="matches">
            @for (c of matches(); track c.id) {
              <li>
                <a
                  routerLink="/products"
                  [queryParams]="{ category: c.slug }"
                  (click)="closed.emit()"
                >
                  {{ c.name }}
                  @if (categories.parentOf(c.slug); as parent) {
                    <small>in {{ parent.name }}</small>
                  }
                </a>
              </li>
            }
          </ul>
        } @else {
          <p class="none">No category matches "{{ term() }}".</p>
        }
      } @else {
        <div class="groups">
          @for (g of categories.groups(); track g.group.id) {
            <section>
              <a
                class="group"
                routerLink="/products"
                [queryParams]="{ category: g.group.slug }"
                (click)="closed.emit()"
              >
                {{ g.group.name }}
              </a>
              @for (c of g.children; track c.id) {
                <a
                  routerLink="/products"
                  [queryParams]="{ category: c.slug }"
                  (click)="closed.emit()"
                >
                  {{ c.name }}
                </a>
              }
            </section>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      max-height: calc(100vh - var(--header-h) - 60px);
      overflow-y: auto;
      background: #fff;
      border-top: 1px solid var(--line);
      box-shadow: 0 24px 40px -20px rgba(15, 23, 42, 0.35);
    }
    .inner {
      padding-block: 1.1rem 1.5rem;
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1.5rem;
      margin-bottom: 1.1rem;
    }
    .find {
      flex: 1 1 280px;
      max-width: 460px;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      height: 2.6rem;
      padding: 0 0.85rem;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
    }
    .find:focus-within {
      border-color: var(--accent);
      background: #fff;
    }
    .find input {
      flex: 1;
      min-width: 0;
      border: 0;
      background: none;
      color: var(--text);
      font: inherit;
      font-size: 0.92rem;
    }
    .find input:focus {
      outline: none;
    }
    .see-all {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--accent-ink);
    }
    .groups {
      columns: 5 190px;
      column-gap: 1.75rem;
    }
    section {
      display: flex;
      flex-direction: column;
      break-inside: avoid;
      margin-bottom: 1.25rem;
    }
    section a {
      padding: 0.22rem 0;
      font-size: 0.87rem;
      color: var(--text-2);
      text-decoration: none;
    }
    section a:hover,
    .matches a:hover {
      color: var(--accent-ink);
    }
    section a.group {
      margin-bottom: 0.25rem;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--text);
    }
    .matches {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 0.25rem 1.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .matches a {
      display: block;
      padding: 0.4rem 0;
      font-size: 0.9rem;
      font-weight: 500;
      text-decoration: none;
    }
    .matches small {
      display: block;
      font-size: 0.75rem;
      font-weight: 400;
      color: var(--muted);
    }
    .none {
      margin: 0;
      color: var(--muted);
    }
  `,
})
export class CategoryMenu {
  private readonly router = inject(Router);
  readonly categories = inject(CategoryService);
  readonly closed = output<void>();
  readonly term = signal('');

  readonly matches = computed(() => {
    const term = this.term().trim().toLowerCase();
    return this.categories
      .all()
      .filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(term));
  });

  constructor() {
    const host = inject(ElementRef<HTMLElement>);
    afterNextRender(() => host.nativeElement.querySelector('input')?.focus());
  }

  openFirstMatch(): void {
    const first = this.matches()[0];
    if (!first) return;
    void this.router.navigate(['/products'], { queryParams: { category: first.slug } });
    this.closed.emit();
  }
}
