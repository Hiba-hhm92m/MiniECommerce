import { Routes } from '@angular/router';
import { authGuard , adminGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'products', pathMatch: 'full' },
  {
    path: 'products',
    loadComponent: () =>
      import('./features/products/product-list/product-list.component')
        .then(m => m.ProductListComponent)
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./features/products/product-detail/product-detail.component')
        .then(m => m.ProductDetailComponent)
  },
  {
  path: 'login',
  loadComponent: () =>
    import('./features/auth/login/login.component').then(m => m.LoginComponent)
},
{
  path: 'register',
  loadComponent: () =>
    import('./features/auth/register/register.component').then(m => m.RegisterComponent)
},
{
  path: 'account',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./features/account/account/account.component').then(m => m.AccountComponent)
},
{
  path: 'admin/products',
  canActivate: [authGuard, adminGuard],
  loadComponent: () =>
    import('./features/admin/product/admin-products/admin-products.component')
      .then(m => m.AdminProductsComponent)
},
  { path: '**', redirectTo: 'products' }
];