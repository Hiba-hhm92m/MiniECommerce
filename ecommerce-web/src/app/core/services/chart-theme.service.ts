import { computed, inject, Injectable } from '@angular/core';

import { ThemeService } from './theme.service';

export interface ChartPalette {
  primary: string;
  primaryContainer: string;
  secondary: string;
  tertiary: string;
  error: string;
  outline: string;
  text: string;
  grid: string;
  surface: string;
}

// Resolves a CSS variable to a real color for the current light/dark mode.
function resolveColor(token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

@Injectable({ providedIn: 'root' })
export class ChartThemeService {
  private readonly theme = inject(ThemeService);

  readonly palette = computed<ChartPalette>(() => {
    this.theme.isDark();   // dependency: recalculate when the theme changes

    return {
      primary: resolveColor('--mat-sys-primary'),
      primaryContainer: resolveColor('--mat-sys-primary-container'),
      secondary: resolveColor('--mat-sys-secondary'),
      tertiary: resolveColor('--mat-sys-tertiary'),
      error: resolveColor('--mat-sys-error'),
      outline: resolveColor('--mat-sys-outline'),
      text: resolveColor('--mat-sys-on-surface-variant'),
      grid: resolveColor('--mat-sys-outline-variant'),
      surface: resolveColor('--mat-sys-surface')
    };
  });
}