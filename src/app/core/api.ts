import { HttpErrorResponse } from '@angular/common/http';

export const API_URL = 'http://localhost:5160/api';

// Turns whatever the server sent back into an Error with a readable message
export function toError(err: HttpErrorResponse): Error {
  if (err.status === 0) return new Error('Cannot reach the server. Is the API running?');

  const body = err.error;
  if (body?.message) return new Error(body.message);

  // ASP.NET validation errors look like { errors: { Field: ["text"] } }
  if (body?.errors) {
    const first = Object.values(body.errors as Record<string, string[]>)[0];
    if (first?.length) return new Error(first[0]);
  }

  if (err.status === 401) return new Error('Please log in again.');
  if (err.status === 403) return new Error('You are not allowed to do that.');
  return new Error('Something went wrong. Try again.');
}