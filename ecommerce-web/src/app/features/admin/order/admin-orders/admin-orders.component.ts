import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, of, switchMap, tap } from 'rxjs';

import { AdminOrder, ORDER_STATUSES, OrderStatus } from '../../../../core/models/order.model';
import { OrderService } from '../../../../core/services/order.service';
import { OrderStatusComponent } from '../../../../shared/components/order-status/order-status.component';

interface OrderQuery {
  page: number;
  pageSize: number;
  status: OrderStatus | null;
}

@Component({
  selector: 'app-admin-orders',
  imports: [
    CurrencyPipe, DatePipe, RouterLink, MatButtonModule, MatFormFieldModule,
    MatPaginatorModule, MatProgressBarModule, MatSelectModule, MatTableModule,
    OrderStatusComponent
  ],
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.scss'
})
export class AdminOrdersComponent {
  private readonly orderService = inject(OrderService);
  private readonly snackBar = inject(MatSnackBar);

  readonly statuses = ORDER_STATUSES;
  readonly displayedColumns = ['id', 'customer', 'status', 'total', 'created', 'actions'];

  readonly query = signal<OrderQuery>({ page: 1, pageSize: 10, status: null });
  readonly orders = signal<AdminOrder[]>([]);
  readonly totalCount = signal(0);
  readonly loading = signal(true);

  constructor() {
    toObservable(this.query)
      .pipe(
        tap(() => this.loading.set(true)),
        switchMap(q =>
          this.orderService.getAdminPaged(q.page, q.pageSize, q.status).pipe(
            catchError(() => {
              this.snackBar.open('Could not load orders.', 'OK', { duration: 3000 });
              return of(null);
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe(result => {
        if (result) {
          this.orders.set(result.items);
          this.totalCount.set(result.totalCount);
        }
        this.loading.set(false);
      });
  }

  onStatus(status: OrderStatus | null): void {
    this.query.update(q => ({ ...q, page: 1, status }));
  }

  onPage(event: PageEvent): void {
    this.query.update(q => ({ ...q, page: event.pageIndex + 1, pageSize: event.pageSize }));
  }
}