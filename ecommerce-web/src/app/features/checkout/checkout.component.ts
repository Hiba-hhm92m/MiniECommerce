import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { CreateOrderRequest } from '../../core/models/order.model';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { extractApiErrors } from '../../core/utils/api-error';

@Component({
  selector: 'app-checkout',
  imports: [
    CurrencyPipe, ReactiveFormsModule, RouterLink,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule
  ],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss'
})
export class CheckoutComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);

  readonly fields = [
    { name: 'shippingFullName', label: 'Full name', autocomplete: 'name' },
    { name: 'shippingAddress', label: 'Address', autocomplete: 'street-address' },
    { name: 'shippingCity', label: 'City', autocomplete: 'address-level2' },
    { name: 'shippingPostalCode', label: 'Postal code', autocomplete: 'postal-code' },
    { name: 'shippingCountry', label: 'Country', autocomplete: 'country-name' }
  ] as const;

  readonly form = this.fb.group({
    shippingFullName: ['', [Validators.required, Validators.maxLength(150)]],
    shippingAddress: ['', [Validators.required, Validators.maxLength(200)]],
    shippingCity: ['', [Validators.required, Validators.maxLength(100)]],
    shippingPostalCode: ['', [Validators.required, Validators.maxLength(20)]],
    shippingCountry: ['', [Validators.required, Validators.maxLength(100)]]
  });

  readonly submitting = signal(false);
  readonly errors = signal<string[]>([]);

  submit(): void {
    if (this.submitting()) return;               // blocks double-clicks

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // only ids and quantities are sent; prices are the server's business
    const request: CreateOrderRequest = {
      items: this.cart.items().map(i => ({ productId: i.productId, quantity: i.quantity })),
      ...this.form.getRawValue()
    };

    this.submitting.set(true);
    this.errors.set([]);

    this.orders.create(request).subscribe({
      next: order => {
        this.cart.clear();
        this.router.navigate(['/orders', order.id], { queryParams: { placed: 1 } });
      },
      error: err => {
        this.errors.set(extractApiErrors(err));
        this.submitting.set(false);
      }
    });
  }
}