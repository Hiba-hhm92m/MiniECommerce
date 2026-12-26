import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { catchError, map, of } from 'rxjs';

import { Category } from '../../core/models/category.model';
import { Product, ProductQuery } from '../../core/models/product.model';
import { SHOP_NAME } from '../../core/constants';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, MatButtonModule, MatIconModule, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);

  readonly shopName = SHOP_NAME;
  readonly heroFailed = signal(false);

  readonly categories = toSignal(
    this.categoryService.getAll().pipe(catchError(() => of([] as Category[]))),
    { initialValue: [] as Category[] }
  );

  readonly featured = toSignal(
    this.load({ ...BASE_QUERY, featured: true }),
    { initialValue: [] as Product[] }
  );

  readonly newArrivals = toSignal(
    this.load({ ...BASE_QUERY, pageSize: 8, sortBy: 'newest', descending: true }),
    { initialValue: [] as Product[] }
  );

  private load(query: ProductQuery) {
    return this.productService.getPaged(query).pipe(
      map(result => result.items),
      catchError(() => of([] as Product[]))
    );
  }
}

const BASE_QUERY: ProductQuery = {
  page: 1,
  pageSize: 4,
  search: '',
  categoryId: null,
  sortBy: 'name',
  descending: false
};