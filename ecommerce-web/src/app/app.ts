import { Component, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { inject } from '@angular/core';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';

import { MatBadgeModule } from '@angular/material/badge';
import { CartService } from './core/services/cart.service';
import { SHOP_NAME } from './core/constants';
import { toSignal } from '@angular/core/rxjs-interop';
import { CategoryService } from './core/services/category.service';
import { Category } from './core/models/category.model';
import { catchError, of } from 'rxjs';

@Component({
  imports: [RouterOutlet,RouterLink,
    MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule,MatBadgeModule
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
  protected readonly shopName = SHOP_NAME;

  protected readonly categories = toSignal(
  inject(CategoryService).getAll().pipe(catchError(() => of([] as Category[]))),
  { initialValue: [] as Category[] }
);
}
