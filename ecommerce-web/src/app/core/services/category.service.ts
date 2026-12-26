import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Category } from '../models/category.model';
import { shareReplay } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/categories`;
  private readonly categories$ = this.http.get<Category[]>(this.baseUrl).pipe(shareReplay(1));

  getAll(): Observable<Category[]> {
    return this.categories$;
  }
}