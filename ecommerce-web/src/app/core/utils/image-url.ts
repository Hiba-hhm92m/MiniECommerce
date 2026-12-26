import { environment } from '../../../environments/environment';

// The database stores "/uploads/products/x.webp"; the browser needs the API's address in front.
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `${environment.assetsUrl}${url}`;
}