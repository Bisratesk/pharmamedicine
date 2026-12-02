import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_URL, toError } from '../api';
import { ActivityLog } from '../models/activity.model';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  constructor(private http: HttpClient) {}

  // Admin only. Newest first.
  getAll(take = 50): Observable<ActivityLog[]> {
    const params = new HttpParams().set('take', take);
    return this.http.get<ActivityLog[]>(`${API_URL}/activity`, { params }).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }
}