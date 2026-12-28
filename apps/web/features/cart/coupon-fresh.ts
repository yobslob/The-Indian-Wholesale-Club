'use client';

import { create } from 'zustand';

/** How long the one moment lasts, with room for the last part to settle (globals.css .coupon-fresh). */
const MOMENT_MS = 900;

/**
 * The coupon the server has just said yes to (D-247): for one moment its check draws, its line comes into the bill and the green settles.
 * Kept in memory only, so a refresh, a second look at the bag or another page never plays it again.
 */
export const useFreshCoupon = create<{ code: string | null; said: string }>(() => ({ code: null, said: '' }));

let timer: ReturnType<typeof setTimeout> | undefined;
export function couponConfirmed(code: string, said: string): void {
  clearTimeout(timer);
  useFreshCoupon.setState({ code, said });
  timer = setTimeout(() => useFreshCoupon.setState({ code: null }), MOMENT_MS);
}
export const couponQuiet = (): void => useFreshCoupon.setState({ code: null, said: '' });
