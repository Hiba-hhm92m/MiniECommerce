import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Dashboard } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  get(days: number): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${environment.apiUrl}/admin/dashboard`, {
      params: new HttpParams().set('days', days)
    });
  }
}