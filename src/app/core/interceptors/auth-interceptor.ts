import { HttpInterceptorFn } from '@angular/common/http';
import { API_URL } from '../api';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('token');

  // No token, or the request isn't going to our API: leave it alone
  if (!token || !req.url.startsWith(API_URL)) return next(req);

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};