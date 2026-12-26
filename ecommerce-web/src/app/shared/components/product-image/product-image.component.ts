import { Component, computed, input, signal } from '@angular/core';

import { resolveImageUrl } from '../../../core/utils/image-url';

@Component({
  selector: 'app-product-image',
  host: { '[style.aspect-ratio]': 'ratio()' },
  template: `
    @if (src(); as source) {
      <img [src]="source" [alt]="alt()" loading="lazy" decoding="async"
           (error)="failedUrl.set(url())" />
    } @else {
      <div class="placeholder" role="img" [attr.aria-label]="alt()">
        <span>{{ initials() }}</span>
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
      overflow: hidden;
      background: var(--mat-sys-surface-container-high);
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s ease;
    }
    :host-context(.product-card:hover) img { transform: scale(1.05); }
    .placeholder {
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
      background: linear-gradient(135deg,
        var(--mat-sys-surface-container-high), var(--mat-sys-surface-container-highest));
      color: var(--mat-sys-primary);
      font: var(--mat-sys-display-small);
      opacity: 0.85;
    }
  `]
})
export class ProductImageComponent {
  readonly url = input<string | null>(null);
  readonly alt = input.required<string>();
  readonly ratio = input('4 / 5');   // CSS aspect-ratio, so the layout never jumps while images load

  protected readonly failedUrl = signal<string | null>(null);

  protected readonly src = computed(() =>
    this.url() !== null && this.url() === this.failedUrl() ? null : resolveImageUrl(this.url()));

  protected readonly initials = computed(() =>
    this.alt().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join(''));
}