"use client";

// The visitor's cart, kept in this browser (localStorage) so it survives a reload and moving between shop pages.
// Only product ids, option ids and quantities are stored; names and prices always come from the server, so an old cart
// can never show or send a stale price.

import { useSyncExternalStore } from "react";
import { CART_STORAGE_KEY, cleanCart, MAX_LINE_QTY, type CartLine } from "@/lib/shop-types";

const CHANGE_EVENT = "ajet-cart-change";
const EMPTY: CartLine[] = [];
let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY };

function read(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cache.raw) return cache.lines;
    cache = { raw, lines: raw ? cleanCart(JSON.parse(raw)) : EMPTY };
    return cache.lines;
  } catch {
    return EMPTY;
  }
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  } catch { /* storage blocked: the cart then only lives until the page closes */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(CHANGE_EVENT, onChange); window.removeEventListener("storage", onChange); };
}

/** The current cart; an empty one on the server and during hydration. */
export const useCart = (): CartLine[] => useSyncExternalStore(subscribe, read, () => EMPTY);

export function addToCart(productId: string, variant: string, qty: number, limit = MAX_LINE_QTY) {
  const lines = [...read()];
  const index = lines.findIndex((line) => line.productId === productId && line.variant === variant);
  if (index >= 0) lines[index] = { ...lines[index], qty: Math.min(limit, lines[index].qty + qty) };
  else lines.push({ productId, variant, qty: Math.min(limit, qty) });
  write(cleanCart(lines));
}

export function setQuantity(productId: string, variant: string, qty: number) {
  write(cleanCart(read().map((line) => (line.productId === productId && line.variant === variant ? { ...line, qty } : line))));
}

export function removeFromCart(productId: string, variant: string) {
  write(read().filter((line) => !(line.productId === productId && line.variant === variant)));
}

export const clearCart = () => write([]);
