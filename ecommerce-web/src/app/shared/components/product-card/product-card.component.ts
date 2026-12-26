import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Product } from '../../../core/models/product.model';
import { CartService, cartResultMessage } from '../../../core/services/cart.service';
import { ProductImageComponent } from '../product-image/product-image.component';

const NEW_FOR_MS = 14 * 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, RouterLink, MatButtonModule, MatIconModule, ProductImageComponent],
  template: `
    <article class="product-card">
      <a class="media" [routerLink]="['/products', product().id]">
        <app-product-image [url]="product().imageUrl" [alt]="product().name" />
        @if (soldOut()) {
          <span class="tag sold-out">Sold out</span>
        } @else if (isNew()) {
          <span class="tag">New</span>
        }
      </a>

      <div class="body">
        <div>
          <span class="category">{{ product().categoryName }}</span>
          <a class="name" [routerLink]="['/products', product().id]">{{ product().name }}</a>
          <span class="price">{{ product().price | currency }}</span>
        </div>

        <button mat-icon-button type="button" (click)="add()" [disabled]="soldOut()"
                [attr.aria-label]="'Add ' + product().name + ' to cart'">
          <mat-icon>add_shopping_cart</mat-icon>
        </button>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .product-card { display: flex; flex-direction: column; gap: 12px; }
    .media { position: relative; display: block; border-radius: var(--mat-sys-corner-small); overflow: hidden; }
    .tag {
      position: absolute; top: 12px; left: 12px; padding: 4px 10px;
      font: var(--mat-sys-label-small); letter-spacing: 0.1em; text-transform: uppercase;
      background: var(--mat-sys-primary); color: var(--mat-sys-on-primary);
    }
    .sold-out { background: var(--mat-sys-surface-container-highest); color: var(--mat-sys-on-surface-variant); }
    .body { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
    .category {
      display: block; font: var(--mat-sys-label-small); letter-spacing: 0.1em;
      text-transform: uppercase; color: var(--mat-sys-on-surface-variant);
    }
    .name {
      display: block; margin: 2px 0; font: var(--mat-sys-title-medium);
      color: var(--mat-sys-on-surface); text-decoration: none;
      &:hover { color: var(--mat-sys-primary); }
    }
    .price { font: var(--mat-sys-title-small); }
  `]
})
export class ProductCardComponent {
  private readonly cart = inject(CartService);
  private readonly snackBar = inject(MatSnackBar);

  readonly product = input.required<Product>();

  protected readonly soldOut = computed(() => this.product().stockQuantity === 0);
  protected readonly isNew = computed(() =>
    Date.now() - new Date(this.product().createdAt).getTime() < NEW_FOR_MS);

  protected add(): void {
    const product = this.product();
    const result = this.cart.add(product);
    this.snackBar.open(cartResultMessage(result, product.name), 'OK', { duration: 2500 });
  }
}