import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ChartConfiguration } from 'chart.js';
import { catchError, of, switchMap, tap } from 'rxjs';

import { Dashboard } from '../../../../core/models/dashboard.model';
import { OrderStatus } from '../../../../core/models/order.model';
import { ChartPalette, ChartThemeService } from '../../../../core/services/chart-theme.service';
import { DashboardService } from '../../../../core/services/dashboard.service';
import { ChartComponent } from '../../../../shared/components/chart/chart.component';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card.component';
import { OrderStatusComponent } from '../../../../shared/components/order-status/order-status.component';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const currencyCompact = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact'
});
const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

// "2026-12-01" -> "Dec 1". Built from parts: new Date('2026-12-01') is UTC midnight
// and shows the previous day for anyone west of Greenwich.
function dayLabel(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return dayFormat.format(new Date(year, month - 1, day));
}

function statusColor(status: OrderStatus, p: ChartPalette): string {
  switch (status) {
    case 'Pending': return p.secondary;
    case 'Paid': return p.primary;
    case 'Shipped': return p.tertiary;
    case 'Delivered': return p.outline;
    case 'Cancelled': return p.error;
  }
}

@Component({
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe, DatePipe, RouterLink, MatButtonModule, MatButtonToggleModule,
    MatCardModule, MatIconModule, MatProgressBarModule,
    ChartComponent, KpiCardComponent, OrderStatusComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly chartTheme = inject(ChartThemeService);

  readonly periods = [7, 30, 90];

  // `tick` lets the refresh button re-run the pipeline with the same period
  readonly request = signal({ days: 30, tick: 0 });
  readonly data = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly hasOrders = computed(() => (this.data()?.orders.value ?? 0) > 0);

  readonly revenueChart = computed<ChartConfiguration<'line'> | null>(() => {
    const d = this.data();
    if (!d) return null;
    const p = this.chartTheme.palette();

    return {
      type: 'line',
      data: {
        labels: d.daily.map(x => dayLabel(x.date)),
        datasets: [{
          label: 'Revenue',
          data: d.daily.map(x => x.revenue),
          borderColor: p.primary,
          backgroundColor: p.primaryContainer,
          fill: true,
          tension: 0.3,
          pointRadius: d.daily.length > 31 ? 0 : 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => currency.format(ctx.parsed.y ?? 0) } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: p.text, maxTicksLimit: 8 } },
          y: {
            beginAtZero: true,
            grid: { color: p.grid },
            ticks: { color: p.text, callback: value => currencyCompact.format(Number(value)) }
          }
        }
      }
    };
  });

  readonly statusChart = computed<ChartConfiguration<'doughnut'> | null>(() => {
    const d = this.data();
    if (!d) return null;
    const p = this.chartTheme.palette();

    return {
      type: 'doughnut',
      data: {
        labels: d.ordersByStatus.map(x => x.status),
        datasets: [{
          data: d.ordersByStatus.map(x => x.count),
          backgroundColor: d.ordersByStatus.map(x => statusColor(x.status, p)),
          borderColor: p.surface,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: { legend: { position: 'bottom', labels: { color: p.text, usePointStyle: true } } }
      }
    };
  });

  readonly categoryChart = computed<ChartConfiguration<'bar'> | null>(() => {
    const d = this.data();
    if (!d) return null;
    const p = this.chartTheme.palette();

    return {
      type: 'bar',
      data: {
        labels: d.revenueByCategory.map(x => x.category),
        datasets: [{
          label: 'Revenue',
          data: d.revenueByCategory.map(x => x.revenue),
          backgroundColor: p.tertiary,
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => currency.format(ctx.parsed.x ?? 0) } }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: p.grid },
            ticks: { color: p.text, callback: value => currencyCompact.format(Number(value)) }
          },
          y: { grid: { display: false }, ticks: { color: p.text } }
        }
      }
    };
  });

  constructor() {
    toObservable(this.request)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(false);
        }),
        switchMap(r =>
          this.dashboardService.get(r.days).pipe(
            catchError(() => {
              this.error.set(true);
              return of(null);
            })
          )
        ),
        takeUntilDestroyed()
      )
      .subscribe(result => {
        if (result) this.data.set(result);
        this.loading.set(false);
      });
  }

  setDays(days: number): void {
    this.request.update(r => ({ ...r, days }));
  }

  refresh(): void {
    this.request.update(r => ({ ...r, tick: r.tick + 1 }));
  }
}