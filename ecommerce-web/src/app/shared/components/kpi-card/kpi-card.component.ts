import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-kpi-card',
  imports: [CurrencyPipe, DecimalPipe, MatCardModule, MatIconModule],
  template: `
    <mat-card appearance="outlined">
      <div class="label">
        <mat-icon>{{ icon() }}</mat-icon>
        <span>{{ label() }}</span>
      </div>

      <div class="value">
        @if (format() === 'currency') {
          {{ value() | currency }}
        } @else {
          {{ value() | number: '1.0-0' }}
        }
      </div>

      <div class="delta" [class]="trend()">
        <mat-icon>{{ trendIcon() }}</mat-icon>
        <span>{{ deltaText() }}</span>
      </div>
    </mat-card>
  `,
  styles: [`
    mat-card { padding: 16px; height: 100%; box-sizing: border-box; }
    .label { display: flex; align-items: center; gap: 8px; color: var(--mat-sys-on-surface-variant); font: var(--mat-sys-label-large); }
    .value { margin: 8px 0; font: var(--mat-sys-headline-medium); }
    .delta { display: flex; align-items: center; gap: 4px; font: var(--mat-sys-body-small); }
    .delta mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .up { color: var(--mat-sys-tertiary); }
    .down { color: var(--mat-sys-error); }
    .flat { color: var(--mat-sys-on-surface-variant); }
  `]
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly icon = input.required<string>();
  readonly value = input.required<number>();
  readonly previous = input.required<number>();
  readonly format = input<'currency' | 'number'>('number');

  // null when there is nothing to compare with (avoids dividing by zero)
  readonly change = computed(() => {
    const previous = this.previous();
    return previous > 0 ? (this.value() - previous) / previous : null;
  });

  readonly trend = computed<'up' | 'down' | 'flat'>(() => {
    const change = this.change();
    return change === null || change === 0 ? 'flat' : change > 0 ? 'up' : 'down';
  });

  readonly trendIcon = computed(() =>
    ({ up: 'trending_up', down: 'trending_down', flat: 'trending_flat' })[this.trend()]);

  readonly deltaText = computed(() => {
    const change = this.change();
    if (change === null) return 'No data for the previous period';

    const sign = change > 0 ? '+' : change < 0 ? '−' : '';
    return `${sign}${Math.abs(change * 100).toFixed(1)}% vs previous period`;
  });
}