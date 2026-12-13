import { HttpErrorResponse } from '@angular/common/http';

export function extractApiErrors(err: HttpErrorResponse): string[] {
  if (err.status === 0) return ['Cannot reach the server.'];

  const errors = err.error?.errors;
  if (Array.isArray(errors)) return errors;
  if (errors && typeof errors === 'object') return Object.values(errors).flat() as string[];

  return ['Something went wrong. Please try again.'];
}