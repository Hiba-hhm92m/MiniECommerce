import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class UploadService {
  private readonly http = inject(HttpClient);

  uploadProductImage(file: File): Observable<{ url: string }> {
    const body = new FormData();
    body.append('file', file);

    // no Content-Type header: the browser adds it, including the multipart boundary
    return this.http.post<{ url: string }>(`${environment.apiUrl}/admin/uploads/product-image`, body);
  }
}