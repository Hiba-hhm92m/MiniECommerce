import { Component, effect, inject, input, output } from '@angular/core';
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

  // the parent owns the filter state and passes it down...
  readonly value = input.required<ProductFilters>();
  // ...and is told when the user changes something
  readonly filtersChange = output<ProductFilters>();

  readonly categories = toSignal(
    this.categoryService.getAll().pipe(catchError(() => of([] as Category[]))),
    { initialValue: [] as Category[] }
  );

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly categoryControl = new FormControl<number | null>(null);

  constructor() {
    // parent -> controls (URL changes, links, back button). No events are emitted, so no loops.
    effect(() => {
      const v = this.value();

      if (v.search !== this.searchControl.value.trim())
        this.searchControl.setValue(v.search, { emitEvent: false });

      if (v.categoryId !== this.categoryControl.value)
        this.categoryControl.setValue(v.categoryId, { emitEvent: false });
    });

    // controls -> parent
    this.searchControl.valueChanges
      .pipe(map(value => value.trim()), debounceTime(300), takeUntilDestroyed())
      .subscribe(() => this.emit());

    this.categoryControl.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.emit());
  }

  private emit(): void {
    const next: ProductFilters = {
      search: this.searchControl.value.trim(),
      categoryId: this.categoryControl.value
    };

    // compare with the parent's state, not with our own history
    const current = this.value();
    if (next.search === current.search && next.categoryId === current.categoryId) return;

    this.filtersChange.emit(next);
  }
}