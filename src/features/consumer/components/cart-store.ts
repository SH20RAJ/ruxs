"use client";
import { useSyncExternalStore } from "react";
import type { PricingRules } from "@/core/pricing";
export type CartType = "daily" | "kids";
export interface CartItem { productId: string; name: string; unitPricePaise: number; qty: number; isVeg: boolean | null; }
export interface Cart { vendorSlug: string; vendorName: string; deliveryFeePaise: number; minOrderPaise: number; pricing?: PricingRules; items: CartItem[]; }
type CartState = Record<CartType, Cart | null>;
const KEY = "ruxs-cart-v2", LEGACY_KEY = "ruxs-cart-v1";
let state: CartState = { daily: null, kids: null }, loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded) return;
  loaded = true;
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<CartState>;
      state = { daily: parsed.daily && Array.isArray(parsed.daily.items) ? parsed.daily : null, kids: parsed.kids && Array.isArray(parsed.kids.items) ? parsed.kids : null };
      return;
    }
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy) { const parsed = JSON.parse(legacy) as Cart; state = { daily: parsed && Array.isArray(parsed.items) ? parsed : null, kids: null }; }
  } catch { state = { daily: null, kids: null }; }
}
function commit(type: CartType, next: Cart | null) {
  state = { ...state, [type]: next && next.items.length > 0 ? next : null };
  try {
    if (state.daily || state.kids) window.localStorage.setItem(KEY, JSON.stringify(state)); else window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(LEGACY_KEY);
  } catch { /* Storage may be blocked; keep this tab usable. */ }
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  load(); listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === KEY || event.key === LEGACY_KEY) { loaded = false; load(); listener(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}
function getSnapshot(type: CartType) { load(); return state[type]; }
export function useCart(type: CartType = "daily"): Cart | null { return useSyncExternalStore(subscribe, () => getSnapshot(type), () => null); }
export type StoreInfo = Omit<Cart, "items">;
export const cartActions = {
  add(store: StoreInfo, item: Omit<CartItem, "qty">, force = false, type: CartType = "daily"): boolean {
    load(); const current = state[type];
    if (current && current.vendorSlug !== store.vendorSlug && !force) return false;
    const base: Cart = current && current.vendorSlug === store.vendorSlug ? current : { ...store, items: [] };
    const existing = base.items.find((entry) => entry.productId === item.productId);
    const items = existing ? base.items.map((entry) => entry.productId === item.productId ? { ...entry, qty: Math.min(20, entry.qty + 1) } : entry) : [...base.items, { ...item, qty: 1 }];
    commit(type, { ...base, ...store, items }); return true;
  },
  setQty(productId: string, qty: number, type: CartType = "daily") {
    load(); const current = state[type]; if (!current) return;
    const items = qty <= 0 ? current.items.filter((item) => item.productId !== productId) : current.items.map((item) => item.productId === productId ? { ...item, qty: Math.min(20, qty) } : item);
    commit(type, { ...current, items });
  },
  clear(type: CartType = "daily") { commit(type, null); },
};
export function cartCount(cart: Cart | null): number { return cart ? cart.items.reduce((total, item) => total + item.qty, 0) : 0; }
export function cartSubtotal(cart: Cart | null): number { return cart ? cart.items.reduce((total, item) => total + item.qty * item.unitPricePaise, 0) : 0; }
