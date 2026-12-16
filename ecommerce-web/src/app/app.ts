import { Component, signal } from '@angular/core';
import { RouterLink,RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { inject } from '@angular/core';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';

import { MatBadgeModule } from '@angular/material/badge';
import { CartService } from './core/services/cart.service';

@Component({
  imports: [RouterOutlet,RouterLinkActive,RouterLink,
    MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule
  ],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('ecommerce-web');
  protected readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly cart = inject(CartService);
}
