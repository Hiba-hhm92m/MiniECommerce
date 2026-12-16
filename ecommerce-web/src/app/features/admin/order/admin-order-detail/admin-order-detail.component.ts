import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';

import { NEXT_STATUSES, Order, OrderStatus } from '../../../../core/models/order.model';
import { OrderService } from '../../../../core/services/order.service';
import { extractApiErrors } from '../../../../core/utils/api-error';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { OrderSummaryComponent } from '../../../../shared/components/order-summary/order-summary.component';

@Component({
  selector: 'app-admin-order-detail',
  imports: [RouterLink, MatButtonModule, MatProgressBarModule, OrderSummaryComponent],
  templateUrl: './admin-order-detail.component.html',
  styleUrl: './admin-order-detail.component.scss'
})
export class AdminOrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrderService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly updating = signal(false);

  readonly actions = computed(() => {
    const order = this.order();
    return order ? NEXT_STATUSES[order.status] : [];
  });

  readonly labels: Record<OrderStatus, string> = {
    Pending: 'Pending',
    Paid: 'Mark as paid',
    Shipped: 'Mark as shipped',
    Delivered: 'Mark as delivered',
    Cancelled: 'Cancel order'
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.orders.getAdminById(id).subscribe({
      next: order => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      }
    });
  }

  change(order: Order, status: OrderStatus): void {
    if (status === 'Cancelled') {
      const ref = this.dialog.open(ConfirmDialogComponent, {
        data: {
          title: 'Cancel order',
          message: `Cancel order #${order.id}? The stock will be returned to the shop.`,
          confirmText: 'Cancel order'
        }
      });

      ref.afterClosed().subscribe(confirmed => {
        if (confirmed) this.apply(order.id, status);
      });
    } else {
      this.apply(order.id, status);
    }
  }

  private apply(id: number, status: OrderStatus): void {
    this.updating.set(true);

    this.orders.updateStatus(id, status).subscribe({
      next: updated => {
        this.order.set(updated);
        this.updating.set(false);
        this.snackBar.open(`Order is now ${updated.status}`, 'OK', { duration: 3000 });
      },
      error: err => {
        this.updating.set(false);
        this.snackBar.open(extractApiErrors(err)[0], 'OK', { duration: 4000 });
      }
    });
  }
}