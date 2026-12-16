import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';

import { Order } from '../../../core/models/order.model';
import { OrderStatusComponent } from '../order-status/order-status.component';

@Component({
  selector: 'app-order-summary',
  imports: [CurrencyPipe, DatePipe, OrderStatusComponent],
  template: `
    <div class="meta">
      <app-order-status [status]="order().status" />
      <span>Placed {{ order().createdAt | date: 'medium' }}</span>
    </div>

    <div class="table-wrapper">
      <table class="lines">
        <thead>
          <tr>
            <th>Product</th>
            <th class="num">Price</th>
            <th class="num">Qty</th>
            <th class="num">Total</th>
          </tr>
        </thead>
        <tbody>
          @for (item of order().items; track item.productId) {
            <tr>
              <td>{{ item.productName }}</td>
              <td class="num">{{ item.unitPrice | currency }}</td>
              <td class="num">{{ item.quantity }}</td>
              <td class="num">{{ item.lineTotal | currency }}</td>
            </tr>
          }
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3">Total</td>
            <td class="num">{{ order().totalAmount | currency }}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <h3>Shipping to</h3>
    <address>
      {{ order().shippingFullName }}<br />
      {{ order().shippingAddress }}<br />
      {{ order().shippingPostalCode }} {{ order().shippingCity }}<br />
      {{ order().shippingCountry }}
    </address>
  `,
  styles: [`
    .meta { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
    .lines { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid var(--mat-sys-outline-variant); }
    th { font: var(--mat-sys-label-large); color: var(--mat-sys-on-surface-variant); }
    .num { text-align: right; }
    tfoot td { font: var(--mat-sys-title-medium); border-bottom: 0; }
    address { font-style: normal; line-height: 1.6; }
  `]
})
export class OrderSummaryComponent {
  readonly order = input.required<Order>();
}