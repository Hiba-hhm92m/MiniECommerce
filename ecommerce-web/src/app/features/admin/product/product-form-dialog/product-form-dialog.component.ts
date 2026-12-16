import { Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';

import { Category } from '../../../../core/models/category.model';
import { Product, SaveProductRequest } from '../../../../core/models/product.model';
import { CategoryService } from '../../../../core/services/category.service';
import { ProductService } from '../../../../core/services/product.service';
import { extractApiErrors } from '../../../../core/utils/api-error';

@Component({
  selector: 'app-product-form-dialog',
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatButtonModule
  ],
  templateUrl: './product-form-dialog.component.html',
  styleUrl: './product-form-dialog.component.scss'
})
export class ProductFormDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly dialogRef = inject<MatDialogRef<ProductFormDialogComponent, boolean>>(MatDialogRef);

  // null = creating, Product = editing (this is the data the opener passes in)
  readonly product = inject<Product | null>(MAT_DIALOG_DATA);
  readonly isEdit = this.product !== null;

  readonly categories = signal<Category[]>([]);
  readonly submitting = signal(false);
  readonly errors = signal<string[]>([]);

  readonly form = this.fb.group({
    name: [this.product?.name ?? '', [Validators.required, Validators.maxLength(200)]],
    description: [this.product?.description ?? '', Validators.maxLength(2000)],
    price: this.fb.control<number | null>(this.product?.price ?? null,
      [Validators.required, Validators.min(0.01)]),
    stockQuantity: this.fb.control<number | null>(this.product?.stockQuantity ?? 0,
      [Validators.required, Validators.min(0)]),
    imageUrl: [this.product?.imageUrl ?? ''],
    categoryId: this.fb.control<number | null>(this.product?.categoryId ?? null,
      Validators.required)
  });

  ngOnInit(): void {
    this.categoryService.getAll().subscribe({
      next: categories => this.categories.set(categories),
      error: () => this.errors.set(['Could not load categories.'])
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const request: SaveProductRequest = {
      name: value.name.trim(),
      description: value.description.trim(),
      price: value.price!,
      stockQuantity: value.stockQuantity!,
      imageUrl: value.imageUrl.trim() || null,
      categoryId: value.categoryId!
    };

    this.submitting.set(true);
    this.errors.set([]);

    const save$ = this.product
      ? this.productService.update(this.product.id, request)
      : this.productService.create(request);

    save$.subscribe({
      next: () => this.dialogRef.close(true),
      error: err => {
        this.errors.set(extractApiErrors(err));
        this.submitting.set(false);
      }
    });
  }
}