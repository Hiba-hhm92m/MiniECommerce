import { Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatIcon } from '@angular/material/icon';

import { Category } from '../../../../core/models/category.model';
import { Product, SaveProductRequest } from '../../../../core/models/product.model';
import { CategoryService } from '../../../../core/services/category.service';
import { ProductService } from '../../../../core/services/product.service';
import { extractApiErrors } from '../../../../core/utils/api-error';
import { UploadService } from '../../../../core/services/upload.service';
import { ProductImageComponent } from '../../../../shared/components/product-image/product-image.component';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-product-form-dialog',
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatButtonModule,MatProgressBar,MatIcon,
    ProductImageComponent
  ],
  templateUrl: './product-form-dialog.component.html',
  styleUrl: './product-form-dialog.component.scss'
})

export class ProductFormDialogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly uploadService = inject(UploadService);
  private readonly dialogRef = inject<MatDialogRef<ProductFormDialogComponent, boolean>>(MatDialogRef);

  readonly product = inject<Product | null>(MAT_DIALOG_DATA);
  readonly isEdit = this.product !== null;

  readonly categories = signal<Category[]>([]);
  readonly submitting = signal(false);
  readonly uploading = signal(false);
  readonly errors = signal<string[]>([]);

  // a signal (not a form control) so the preview updates the moment an upload finishes
  readonly imageUrl = signal<string | null>(this.product?.imageUrl ?? null);

  readonly form = this.fb.group({
    name: [this.product?.name ?? '', [Validators.required, Validators.maxLength(200)]],
    description: [this.product?.description ?? '', Validators.maxLength(2000)],
    price: this.fb.control<number | null>(this.product?.price ?? null, [Validators.required, Validators.min(0.01)]),
    stockQuantity: this.fb.control<number | null>(this.product?.stockQuantity ?? 0, [Validators.required, Validators.min(0)]),
    categoryId: this.fb.control<number | null>(this.product?.categoryId ?? null, Validators.required),
    isFeatured: [this.product?.isFeatured ?? false]
  });

  ngOnInit(): void {
    this.categoryService.getAll().subscribe({
      next: categories => this.categories.set(categories),
      error: () => this.errors.set(['Could not load categories.'])
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';                      // lets the admin pick the same file again
    if (!file) return;

    // quick feedback only: the server re-checks everything
    if (!ALLOWED_TYPES.includes(file.type)) {
      this.errors.set(['Please choose a JPG, PNG or WebP image.']);
      return;
    }
    if (file.size > MAX_BYTES) {
      this.errors.set(['The image must be 5 MB or smaller.']);
      return;
    }

    this.errors.set([]);
    this.uploading.set(true);

    this.uploadService.uploadProductImage(file).subscribe({
      next: result => {
        this.imageUrl.set(result.url);
        this.uploading.set(false);
      },
      error: err => {
        this.errors.set(extractApiErrors(err));
        this.uploading.set(false);
      }
    });
  }

  removeImage(): void {
    this.imageUrl.set(null);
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
      imageUrl: this.imageUrl(),
      categoryId: value.categoryId!,
      isFeatured: value.isFeatured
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