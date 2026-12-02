import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { API_URL, toError } from '../api';
import { LoginRequest, LoginResponse, RegisterRequest, User } from '../models/user.model';
import { RealtimeService } from './realtime';

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser = signal<User | null>(JSON.parse(localStorage.getItem('user') ?? 'null'));

  constructor(private http: HttpClient, private realtime: RealtimeService) {}

  login(req: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, req).pipe(
      tap(res => {
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        this.currentUser.set(res.user);
        this.realtime.connect();
      }),
      catchError(err => throwError(() => toError(err)))
    );
  }

  register(req: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${API_URL}/auth/register`, req).pipe(
      catchError(err => throwError(() => toError(err)))
    );
  }

  logout() {
    this.realtime.disconnect();
    localStorage.clear();
    this.currentUser.set(null);
  }
}