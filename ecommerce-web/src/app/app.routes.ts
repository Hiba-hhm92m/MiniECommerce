import { Routes } from '@angular/router';
import { authGuard , adminGuard } from './core/guards/auth.guard';
import { cartNotEmptyGuard } from './core/guards/cart.guard';

export const routes: Routes = [
  {
  path: '',
  pathMatch: 'full',
  loadComponent: () =>
    import('./features/home/home.component').then(m => m.HomeComponent)
},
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
{
  path: 'cart',
  loadComponent: () =>
    import('./features/cart/cart.component').then(m => m.CartComponent)
},
{
  path: 'checkout',
  canActivate: [authGuard, cartNotEmptyGuard],
  loadComponent: () =>
    import('./features/checkout/checkout.component').then(m => m.CheckoutComponent)
},
{
  path: 'orders',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./features/orders/order-list/order-list.component').then(m => m.OrderListComponent)
},
{
  path: 'orders/:id',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./features/orders/order-detail/order-detail.component').then(m => m.OrderDetailComponent)
},
{
  path: 'admin/orders',
  canActivate: [authGuard, adminGuard],
  loadComponent: () =>
    import('./features/admin/order/admin-orders/admin-orders.component').then(m => m.AdminOrdersComponent)
},
{
  path: 'admin/orders/:id',
  canActivate: [authGuard, adminGuard],
  loadComponent: () =>
    import('./features/admin/order/admin-order-detail/admin-order-detail.component').then(m => m.AdminOrderDetailComponent)
},
{ path: 'admin', pathMatch: 'full', redirectTo: 'admin/dashboard' },
{
  path: 'admin/dashboard',
  canActivate: [authGuard, adminGuard],
  loadComponent: () =>
    import('./features/admin/dashboard/dashboard/dashboard.component').then(m => m.DashboardComponent)
},
  { path: '**', redirectTo: 'products' }
];