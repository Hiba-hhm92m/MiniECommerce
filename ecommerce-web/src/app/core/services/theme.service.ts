import { computed, effect, Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'theme_mode';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _mode = signal<ThemeMode>(this.loadInitialMode());

  readonly isDark = computed(() => this._mode() === 'dark');

  constructor() {
    // runs now, and again every time the mode changes
    effect(() => {
      document.documentElement.style.colorScheme = this._mode();
    });
  }

  toggle(): void {
    this._mode.update(mode => (mode === 'dark' ? 'light' : 'dark'));
    try {
      localStorage.setItem(STORAGE_KEY, this._mode());
    } catch {
      // storage unavailable (private mode): the toggle still works for this visit
    }
  }

  private loadInitialMode(): ThemeMode {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore and fall back to the system preference
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}