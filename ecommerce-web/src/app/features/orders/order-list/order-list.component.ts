import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { Order } from '../../../core/models/order.model';
import { OrderService } from '../../../core/services/order.service';
import { OrderStatusComponent } from '../../../shared/components/order-status/order-status.component';

@Component({
  selector: 'app-order-list',
  imports: [
    CurrencyPipe, DatePipe, RouterLink, MatButtonModule, MatCardModule,
    MatProgressBarModule, OrderStatusComponent
  ],
  templateUrl: './order-list.component.html',
  styleUrl: './order-list.component.scss'
})
export class OrderListComponent implements OnInit {
  private readonly orderService = inject(OrderService);

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
    this.orderService.getMine().subscribe({
      next: orders => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }
}