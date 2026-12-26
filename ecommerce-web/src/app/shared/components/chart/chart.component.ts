import { Component, DestroyRef, effect, ElementRef, inject, input } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-chart',
  template: '',
  styles: [`:host { display: block; position: relative; height: 100%; }`]
})
export class ChartComponent {
  // `any`: this wrapper accepts every chart type
  readonly config = input.required<ChartConfiguration<any>>();
  readonly label = input('Chart');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private chart: Chart | null = null;

  constructor() {
    effect(() => {
      const config = this.config();
      const label = this.label();

      this.chart?.destroy();

      const canvas = document.createElement('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', label);
      this.host.nativeElement.replaceChildren(canvas);

      this.chart = new Chart(canvas, config);
    });

    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }
}