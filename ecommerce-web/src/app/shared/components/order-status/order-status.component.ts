import { Component, computed, input } from '@angular/core';

import { OrderStatus } from '../../../core/models/order.model';

@Component({
  selector: 'app-order-status',
  template: `<span class="badge" [class]="cssClass()">{{ status() }}</span>`,
  styles: [`
    .badge {
      display: inline-block;
      padding: 2px 10px;
      border-radius: var(--mat-sys-corner-small);
      font: var(--mat-sys-label-large);
    }
    .pending   { background: var(--mat-sys-secondary-container); color: var(--mat-sys-on-secondary-container); }
    .paid      { background: var(--mat-sys-primary-container);   color: var(--mat-sys-on-primary-container); }
    .shipped   { background: var(--mat-sys-tertiary-container);  color: var(--mat-sys-on-tertiary-container); }
    .delivered { background: var(--mat-sys-tertiary);            color: var(--mat-sys-on-tertiary); }
    .cancelled { background: var(--mat-sys-error-container);     color: var(--mat-sys-on-error-container); }
  `]
})
export class OrderStatusComponent {
  readonly status = input.required<OrderStatus>();
  protected readonly cssClass = computed(() => this.status().toLowerCase());
}