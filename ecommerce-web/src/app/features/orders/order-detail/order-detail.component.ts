import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';

import { Order } from '../../../core/models/order.model';
import { OrderService } from '../../../core/services/order.service';
import { extractApiErrors } from '../../../core/utils/api-error';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { OrderSummaryComponent } from '../../../shared/components/order-summary/order-summary.component';

@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, MatButtonModule, MatProgressBarModule, OrderSummaryComponent],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss'
})
export class OrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrderService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly justPlaced = this.route.snapshot.queryParamMap.has('placed');

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.orders.getById(id).subscribe({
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

  cancel(order: Order): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Cancel order',
        message: `Cancel order #${order.id}? This cannot be undone.`,
        confirmText: 'Cancel order'
      }
    });

    ref.afterClosed().subscribe(confirmed => {
      if (!confirmed) return;

      this.orders.cancel(order.id).subscribe({
        next: updated => {
          this.order.set(updated);
          this.snackBar.open('Order cancelled', 'OK', { duration: 3000 });
        },
        error: err =>
          this.snackBar.open(extractApiErrors(err)[0], 'OK', { duration: 4000 })
      });
    });
  }
}