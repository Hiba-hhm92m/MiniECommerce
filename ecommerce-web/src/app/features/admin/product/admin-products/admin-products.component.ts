import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, of, switchMap, tap } from 'rxjs';

import { Product, ProductQuery } from '../../../../core/models/product.model';
import { ProductService } from '../../../../core/services/product.service';
import {
  ProductFilters, ProductFiltersComponent
} from '../../../../shared/components/product-filters/product-filters.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { ProductFormDialogComponent } from '../product-form-dialog/product-form-dialog.component';
import { ProductImageComponent } from '../../../../shared/components/product-image/product-image.component';

@Component({
  selector: 'app-admin-products',
  imports: [
    CurrencyPipe, MatTableModule, MatSortModule, MatPaginatorModule, MatButtonModule,
    MatIconModule, MatProgressBarModule, ProductFiltersComponent,
    ProductImageComponent
  ],
  templateUrl: './admin-products.component.html',
  styleUrl: './admin-products.component.scss'
})
export class AdminProductsComponent {
  private readonly productService = inject(ProductService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly displayedColumns = ['image','name', 'category', 'price', 'stock', 'actions'];

  // the single source of truth for what the table shows
  readonly query = signal<ProductQuery>({
    page: 1,
    pageSize: 10,
    search: '',
    categoryId: null,
    sortBy: 'name',
    descending: false
  });

  readonly products = signal<Product[]>([]);
  readonly totalCount = signal(0);
  readonly loading = signal(true);
  readonly filters = computed(() => ({
    search: this.query().search,
    categoryId: this.query().categoryId
  }));

  constructor() {
    toObservable(this.query)
      .pipe(
        tap(() => this.loading.set(true)),
        switchMap(q =>
          this.productService.getPaged(q).pipe(
            catchError(() => {
              this.notify('Could not load products.');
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

  onSort(sort: Sort): void {
    this.query.update(q => ({ ...q, page: 1, sortBy: sort.active, descending: sort.direction === 'desc' }));
  }

  onPage(event: PageEvent): void {
    this.query.update(q => ({ ...q, page: event.pageIndex + 1, pageSize: event.pageSize }));
  }

  openForm(product?: Product): void {
    const ref = this.dialog.open(ProductFormDialogComponent, {
      width: '520px',
      data: product ?? null
    });

    ref.afterClosed().subscribe(saved => {
      if (saved) {
        this.notify(product ? 'Product updated' : 'Product created');
        this.reload();
      }
    });
  }

  confirmDelete(product: Product): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete product',
        message: `Delete "${product.name}"? This cannot be undone.`,
        confirmText: 'Delete'
      }
    });

    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;

      this.productService.delete(product.id).subscribe({
        next: () => {
          this.notify('Product deleted');

          // if that was the only row on the last page, step back one page
          const wasLastRow = this.products().length === 1 && this.query().page > 1;
          this.query.update(q => ({ ...q, page: wasLastRow ? q.page - 1 : q.page }));
        },
        error: () => this.notify('Could not delete the product.')
      });
    });
  }

  // a new object reference re-triggers the pipeline with the same filters
  private reload(): void {
    this.query.update(q => ({ ...q }));
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 3000 });
  }
}