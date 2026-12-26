import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Product } from '../../../core/models/product.model';
import { CartService, cartResultMessage } from '../../../core/services/cart.service';
import { ProductService } from '../../../core/services/product.service';
import { ProductImageComponent } from '../../../shared/components/product-image/product-image.component';

@Component({
  selector: 'app-product-detail',
  imports: [
    CurrencyPipe, RouterLink, MatButtonModule, MatIconModule,
    MatProgressBarModule, ProductImageComponent
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly snackBar = inject(MatSnackBar);

  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.productService.getById(id).subscribe({
      next: product => {
        this.product.set(product);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      }
    });
  }

  stockText(product: Product): string {
    if (product.stockQuantity === 0) return 'Sold out';
    if (product.stockQuantity <= 5) return `Only ${product.stockQuantity} left`;
    return 'In stock';
  }

  addToCart(product: Product): void {
    const result = this.cart.add(product);
    this.snackBar.open(cartResultMessage(result, product.name), 'OK', { duration: 2500 });
  }
}