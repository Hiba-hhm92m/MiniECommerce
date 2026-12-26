import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Params, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { catchError, map, of, switchMap, tap } from 'rxjs';

import { Product, ProductQuery } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';
import {
  ProductFilters, ProductFiltersComponent
} from '../../../shared/components/product-filters/product-filters.component';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';

const PAGE_SIZES = [12, 24, 48];

@Component({
  selector: 'app-product-list',
  imports: [
    RouterLink, MatButtonModule, MatFormFieldModule, MatPaginatorModule,
    MatProgressBarModule, MatSelectModule, ProductFiltersComponent, ProductCardComponent
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss'
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly pageSizes = PAGE_SIZES;

  readonly sortOptions = [
    { key: 'newest', label: 'Newest', sortBy: 'newest', descending: true },
    { key: 'name-asc', label: 'Name (A–Z)', sortBy: 'name', descending: false },
    { key: 'name-desc', label: 'Name (Z–A)', sortBy: 'name', descending: true },
    { key: 'price-asc', label: 'Price: low to high', sortBy: 'price', descending: false },
    { key: 'price-desc', label: 'Price: high to low', sortBy: 'price', descending: true }
  ];

  // URL -> query. The URL is the single source of truth.
  readonly query = toSignal(
    this.route.queryParamMap.pipe(map(params => this.parse(params))),
    { requireSync: true }
  );

  readonly filters = computed<ProductFilters>(() => ({
    search: this.query().search,
    categoryId: this.query().categoryId
  }));

  readonly sortKey = computed(() => {
    const q = this.query();
    return this.sortOptions.find(o => o.sortBy === q.sortBy && o.descending === q.descending)?.key ?? 'newest';
  });

  readonly products = signal<Product[]>([]);
  readonly totalCount = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    toObservable(this.query)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(q =>
          this.productService.getPaged(q).pipe(
            catchError(() => {
              this.error.set('Could not load products. Please try again.');
              return of(null);
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe(result => {
        if (result) {
          this.products.set(result.items);
          this.totalCount.set(result.totalCount);
        }
        this.loading.set(false);
      });
  }

  onFilters(filters: ProductFilters): void {
    // replaceUrl: typing in the search box should not fill the back-button history
    this.go({ q: filters.search || null, category: filters.categoryId, page: null }, true);
  }

  onSort(key: string): void {
    this.go({ sort: key === 'newest' ? null : key, page: null });
  }

  onPage(event: PageEvent): void {
    this.go({
      page: event.pageIndex > 0 ? event.pageIndex + 1 : null,
      size: event.pageSize !== PAGE_SIZES[0] ? event.pageSize : null
    });
  }

  // Anything can be typed into a URL, so every value is validated here.
  private parse(params: ParamMap): ProductQuery {
    const sort = this.sortOptions.find(o => o.key === params.get('sort')) ?? this.sortOptions[0];
    const category = Number(params.get('category'));
    const page = Number(params.get('page'));
    const size = Number(params.get('size'));

    return {
      page: Number.isInteger(page) && page >= 1 ? page : 1,
      pageSize: PAGE_SIZES.includes(size) ? size : PAGE_SIZES[0],
      search: params.get('q')?.trim() ?? '',
      categoryId: Number.isInteger(category) && category > 0 ? category : null,
      sortBy: sort.sortBy,
      descending: sort.descending
    };
  }

  // 'merge' keeps the other params; a null value removes that param (clean URLs)
  private go(changes: Params, replaceUrl = false): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: changes,
      queryParamsHandling: 'merge',
      replaceUrl
    });
  }
}