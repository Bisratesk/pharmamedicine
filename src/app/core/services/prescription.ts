import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_URL, toError } from '../api';

@Injectable({ providedIn: 'root' })
export class PrescriptionService {
  constructor(private http: HttpClient) {}

  upload(file: File): Observable<string[]> {
    const form = new FormData();
    form.append('file', file);   // the field name must be "file"

    return this.http.post<{ medicines: string[] }>(`${API_URL}/prescriptions`, form).pipe(
      map(r => r.medicines),
      catchError(err => throwError(() => toError(err)))
    );
  }
}