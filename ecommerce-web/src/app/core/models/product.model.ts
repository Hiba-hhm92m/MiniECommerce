export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  imageUrl: string | null;
  categoryId: number;
  categoryName: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface SaveProductRequest {
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  imageUrl: string | null;
  categoryId: number;
  isFeatured: boolean;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ProductQuery {
  page: number;          
  pageSize: number;
  search: string;
  categoryId: number | null;
  sortBy: string;
  descending: boolean;
  featured?: boolean;
}