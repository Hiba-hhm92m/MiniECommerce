import { Component, inject, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { catchError, debounceTime, distinctUntilChanged, map, of } from 'rxjs';

import { Category } from '../../../core/models/category.model';
import { CategoryService } from '../../../core/services/category.service';

export interface ProductFilters {
  search: string;
  categoryId: number | null;
}

@Component({
  selector: 'app-product-filters',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule],
  templateUrl: './product-filters.component.html',
  styleUrl: './product-filters.component.scss'
})
export class ProductFiltersComponent {
  private readonly categoryService = inject(CategoryService);

  readonly filtersChange = output<ProductFilters>();

  readonly categories = toSignal(
    this.categoryService.getAll().pipe(catchError(() => of([] as Category[]))),
    { initialValue: [] as Category[] }
  );

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly categoryControl = new FormControl<number | null>(null);

  constructor() {
    // typing: wait for a 300 ms pause, ignore repeats
    this.searchControl.valueChanges
      .pipe(
        map(value => value.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed()
      )
      .subscribe(() => this.emit());

    // choosing a category: emit immediately
    this.categoryControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.emit());
  }

  private emit(): void {
    this.filtersChange.emit({
      search: this.searchControl.value.trim(),
      categoryId: this.categoryControl.value
    });
  }
}