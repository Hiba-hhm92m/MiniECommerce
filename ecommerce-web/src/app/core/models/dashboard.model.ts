import { AdminOrder, OrderStatus } from './order.model';

export interface Kpi {
  value: number;
  previousValue: number;
}

export interface DailyStat {
  date: string;       // "2026-12-01"
  revenue: number;
  orders: number;
}

export interface StatusCount {
  status: OrderStatus;
  count: number;
}

export interface TopProduct {
  productId: number;
  name: string;
  unitsSold: number;
  revenue: number;
}

export interface CategoryRevenue {
  category: string;
  revenue: number;
}

export interface LowStockProduct {
  id: number;
  name: string;
  stockQuantity: number;
}

export interface Dashboard {
  days: number;
  revenue: Kpi;
  orders: Kpi;
  averageOrderValue: Kpi;
  activeCustomers: Kpi;
  pendingOrders: number;
  lowStockCount: number;
  lowStockThreshold: number;
  daily: DailyStat[];
  ordersByStatus: StatusCount[];
  topProducts: TopProduct[];
  revenueByCategory: CategoryRevenue[];
  lowStock: LowStockProduct[];
  recentOrders: AdminOrder[];
}