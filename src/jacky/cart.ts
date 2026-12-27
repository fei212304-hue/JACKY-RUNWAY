import { findProduct, type TurntableLook } from "./looks";

export interface CartLine {
  key: string;
  lookId: string;
  pieceId: string;
  size: string;
  qty: number;
}

export const CART_STORAGE_KEY = "jacky-runway-cart-v1";
export const lineKey = (lookId: string, pieceId: string, size: string) => `${lookId}::${pieceId}::${size}`;

export function addLine(cart: CartLine[], lookId: string, pieceId: string, size: string): CartLine[] {
  const key = lineKey(lookId, pieceId, size);
  if (cart.some((line) => line.key === key)) return cart;
  return [...cart, { key, lookId, pieceId, size, qty: 1 }];
}

export function addWholeLook(cart: CartLine[], look: TurntableLook, selectedSizes: Record<string, string>): CartLine[] {
  return look.pieces.reduce((next, piece) => {
    const preferred = selectedSizes[piece.id] ?? piece.sizes[0];
    return addLine(next, look.id, piece.id, preferred);
  }, cart);
}

export function changeQty(cart: CartLine[], key: string, delta: number): CartLine[] {
  return cart.flatMap((line) => {
    if (line.key !== key) return [line];
    const qty = Math.min(9, Math.max(0, line.qty + delta));
    return qty === 0 ? [] : [{ ...line, qty }];
  });
}

export const removeLine = (cart: CartLine[], key: string): CartLine[] => cart.filter((line) => line.key !== key);

export const cartCount = (cart: CartLine[]): number => cart.reduce((sum, line) => sum + line.qty, 0);

export function cartTotal(cart: CartLine[]): number {
  return cart.reduce((sum, line) => {
    const found = findProduct(line.lookId, line.pieceId);
    return sum + (found ? found.piece.price * line.qty : 0);
  }, 0);
}

/** Tolerate corrupt, old or hand-edited localStorage without crashing the storefront. */
export function sanitizeCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const cleaned: CartLine[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object") continue;
    const raw = candidate as Record<string, unknown>;
    if (typeof raw.lookId !== "string" || typeof raw.pieceId !== "string" || typeof raw.size !== "string") continue;
    const found = findProduct(raw.lookId, raw.pieceId);
    if (!found || !found.piece.sizes.includes(raw.size)) continue;
    const qty = Number.isFinite(raw.qty) ? Math.min(9, Math.max(1, Math.trunc(Number(raw.qty)))) : 1;
    const key = lineKey(raw.lookId, raw.pieceId, raw.size);
    if (cleaned.some((line) => line.key === key)) continue;
    cleaned.push({ key, lookId: raw.lookId, pieceId: raw.pieceId, size: raw.size, qty });
  }
  return cleaned;
}

export function readCart(): CartLine[] {
  try {
    return sanitizeCart(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function writeCart(cart: CartLine[]): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    /* Private mode or quota: the in-memory cart still works for this visit. */
  }
}
