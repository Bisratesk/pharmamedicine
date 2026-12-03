import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { API_URL, toError } from '../api';
import { Pharmacy, PharmacyRequest, PharmacyStatus } from '../models/pharmacy.model';

@Injectable({ providedIn: 'root' })
export class PharmacyService {
  constructor(private http: HttpClient) {}

  register(req: PharmacyRequest, licenseImage: File): Observable<Pharmacy> {
    const form = new FormData();
    form.append('name', req.name);
    form.append('address', req.address);
    form.append('phone', req.phone);
    form.append('licenseNumber', req.licenseNumber);
    form.append('latitude', String(req.latitude));
    form.append('longitude', String(req.longitude));
    form.append('openingTime', req.openingTime);
    form.append('closingTime', req.closingTime);
    form.append('licenseImage', licenseImage);

    return this.http.post<Pharmacy>(`${API_URL}/pharmacies`, form).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  getLicenseImage(id: number): Observable<Blob> {
    return this.http.get(`${API_URL}/pharmacies/${id}/license-image`, { responseType: 'blob' }).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  // The server answers 404 when the owner has no pharmacy yet.
  // The owner page expects null in that case, so we turn the 404 into null.
  getMine(): Observable<Pharmacy | null> {
    return this.http.get<Pharmacy>(`${API_URL}/pharmacies/mine`).pipe(
      catchError((err: HttpErrorResponse) =>
        err.status === 404 ? of(null) : throwError(() => toError(err))
      )
    );
  }

  // Admin only. Both filters are optional.
  getAll(status?: PharmacyStatus, search?: string): Observable<Pharmacy[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (search) params = params.set('search', search);

    return this.http.get<Pharmacy[]>(`${API_URL}/pharmacies`, { params }).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  getPending(): Observable<Pharmacy[]> {
    return this.getAll('Pending');
  }

  // Admin only
  setStatus(id: number, status: PharmacyStatus): Observable<Pharmacy> {
    return this.http.put<Pharmacy>(`${API_URL}/pharmacies/${id}/status`, { status }).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

}