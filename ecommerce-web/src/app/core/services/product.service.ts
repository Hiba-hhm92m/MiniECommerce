import { inject, Injectable } from '@angular/core';
import { HttpClient ,HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PagedResult, Product, ProductQuery, SaveProductRequest } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/products`;

  getAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.baseUrl);
  }

  getPaged(q: ProductQuery): Observable<PagedResult<Product>> {
    let params = new HttpParams()
    .set('page', q.page)
    .set('pageSize', q.pageSize)
    .set('sortBy', q.sortBy)
    .set('descending', q.descending);

    if (q.search) params = params.set('search', q.search);
    if (q.categoryId !== null) params = params.set('categoryId', q.categoryId);
    if (q.featured) params = params.set('featured', true);

    return this.http.get<PagedResult<Product>>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.baseUrl}/${id}`);
  }

  create(request: SaveProductRequest): Observable<Product> {
  return this.http.post<Product>(this.baseUrl, request);
}

update(id: number, request: SaveProductRequest): Observable<Product> {
  return this.http.put<Product>(`${this.baseUrl}/${id}`, request);
}

delete(id: number): Observable<void> {
  return this.http.delete<void>(`${this.baseUrl}/${id}`);
}
}