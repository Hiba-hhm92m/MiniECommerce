import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { catchError, of, switchMap, tap } from 'rxjs';

import { Product, ProductQuery } from '../../../core/models/product.model';
import { ProductService } from '../../../core/services/product.service';
import {
  ProductFilters, ProductFiltersComponent
} from '../../../shared/components/product-filters/product-filters.component';

import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CartService, cartResultMessage } from '../../../core/services/cart.service';

@Component({
  selector: 'app-product-list',
  imports: [
    CurrencyPipe, RouterLink, MatCardModule, MatButtonModule, MatFormFieldModule,
    MatSelectModule, MatPaginatorModule, MatProgressBarModule, ProductFiltersComponent
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss'
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly snackBar = inject(MatSnackBar);

  readonly sortOptions = [
    { key: 'name-asc', label: 'Name (A–Z)', sortBy: 'name', descending: false },
    { key: 'name-desc', label: 'Name (Z–A)', sortBy: 'name', descending: true },
    { key: 'price-asc', label: 'Price: low to high', sortBy: 'price', descending: false },
    { key: 'price-desc', label: 'Price: high to low', sortBy: 'price', descending: true }
  ];

  readonly query = signal<ProductQuery>({
    page: 1,
    pageSize: 12,
    search: '',
    categoryId: null,
    sortBy: 'name',
    descending: false
  });

  readonly sortKey = signal('name-asc');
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
              this.error.set('Could not load products. Is the API running?');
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
    this.query.update(q => ({ ...q, page: 1, search: filters.search, categoryId: filters.categoryId }));
  }

  onSortChange(key: string): void {
    const option = this.sortOptions.find(o => o.key === key)!;
    this.sortKey.set(key);
    this.query.update(q => ({ ...q, page: 1, sortBy: option.sortBy, descending: option.descending }));
  }

  onPage(event: PageEvent): void {
    this.query.update(q => ({ ...q, page: event.pageIndex + 1, pageSize: event.pageSize }));
  }

  addToCart(product: Product): void {
    const result = this.cart.add(product);
    this.snackBar.open(cartResultMessage(result, product.name), 'OK', { duration: 2500 });
  }
}