import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_URL, toError } from '../api';
import { AdminStockRow, StockItem, StockRequest } from '../models/stock.model';
import { SearchResult } from '../models/search.model';

@Injectable({ providedIn: 'root' })
export class StockService {
  constructor(private http: HttpClient) {}

  getByPharmacy(pharmacyId: number): Observable<StockItem[]> {
    return this.http.get<StockItem[]>(`${API_URL}/pharmacies/${pharmacyId}/stock`).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  add(pharmacyId: number, req: StockRequest): Observable<StockItem> {
    return this.http.post<StockItem>(`${API_URL}/pharmacies/${pharmacyId}/stock`, req).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  update(id: number, req: StockRequest): Observable<StockItem> {
    return this.http.put<StockItem>(`${API_URL}/stock/${id}`, req).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/stock/${id}`).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  // Admin only: every medicine in every pharmacy
  getAll(): Observable<AdminStockRow[]> {
    return this.http.get<AdminStockRow[]>(`${API_URL}/stock`).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  // Customer only
  search(term: string): Observable<SearchResult[]> {
    const params = new HttpParams().set('medicine', term.trim());
    return this.http.get<SearchResult[]>(`${API_URL}/search`, { params }).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }
}