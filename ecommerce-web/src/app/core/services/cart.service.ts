import { computed, effect, Injectable, signal } from '@angular/core';

import { Product } from '../models/product.model';

export interface CartItem {
  productId: number;
  name: string;
  unitPrice: number;     // for display only; the server uses its own price
  quantity: number;
  maxQuantity: number;   // min(99, stock when added)
}

export type AddToCartResult = 'added' | 'limit-reached' | 'out-of-stock';

const STORAGE_KEY = 'cart_items';
const MAX_PER_PRODUCT = 99;

export function cartResultMessage(result: AddToCartResult, name: string): string {
  switch (result) {
    case 'added':
      return `Added "${name}" to your cart`;
    case 'limit-reached':
      return `You already have the maximum available of "${name}" in your cart`;
    case 'out-of-stock':
      return `"${name}" is out of stock`;
  }
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _items = signal<CartItem[]>(this.load());

  readonly items = this._items.asReadonly();
  readonly isEmpty = computed(() => this._items().length === 0);
  readonly itemCount = computed(() => this._items().reduce((n, i) => n + i.quantity, 0));
  readonly subtotal = computed(() => this._items().reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));

  constructor() {
    // persist whenever the cart changes
    effect(() => {
      const items = this._items();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      } catch {
        // storage unavailable: the cart still works until the tab closes
      }
    });
  }

  add(product: Product, quantity = 1): AddToCartResult {
    const max = Math.min(MAX_PER_PRODUCT, product.stockQuantity);
    if (max <= 0) return 'out-of-stock';

    const existing = this._items().find(i => i.productId === product.id);
    const current = existing?.quantity ?? 0;
    if (current >= max) return 'limit-reached';

    const newQuantity = Math.min(current + quantity, max);

    if (existing) {
      this._items.update(items => items.map(i =>
        i.productId === product.id
          ? { ...i, name: product.name, unitPrice: product.price, quantity: newQuantity, maxQuantity: max }
          : i));
    } else {
      this._items.update(items => [...items, {
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        quantity: newQuantity,
        maxQuantity: max
      }]);
    }
    return 'added';
  }

  setQuantity(productId: number, quantity: number): void {
    const wanted = Number.isFinite(quantity) ? Math.floor(quantity) : 1;

    this._items.update(items => items.map(i =>
      i.productId === productId
        ? { ...i, quantity: Math.min(Math.max(1, wanted), i.maxQuantity) }
        : i));
  }

  remove(productId: number): void {
    this._items.update(items => items.filter(i => i.productId !== productId));
  }

  clear(): void {
    this._items.set([]);
  }

  private load(): CartItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
    } catch {
      return [];
    }
  }
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;

  return Number.isInteger(v['productId'])
    && typeof v['name'] === 'string'
    && typeof v['unitPrice'] === 'number'
    && Number.isInteger(v['quantity']) && (v['quantity'] as number) > 0
    && Number.isInteger(v['maxQuantity']) && (v['maxQuantity'] as number) > 0;
}