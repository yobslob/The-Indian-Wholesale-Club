'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { createPromoCode, updatePromoCode } from '@repo/db/admin';

import { requireAdminAction } from '../guard';

// Admin → Promotions: the coupons (D-191), off with D-208, back with D-222.

/** Empty input = not decided yet = NULL (D-047, Q-18). Never a default. */
const optionalNumber = (schema: z.ZodNumber) =>
  z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : Number(v)))
    .pipe(schema.nullable());
const optionalCents = z
  .string()
  .trim()
  .transform((v) => (v === '' ? null : Math.round(Number(v) * 100)))
  .pipe(z.number().int().min(0).nullable());

export async function createPromoAction(form: FormData): Promise<void> {
  const { client } = await requireAdminAction();
  const input = z
    .object({
      code: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9_-]{3,30}$/),
      discountType: z.enum(['percentage', 'fixed']),
      value: z.coerce.number().positive(),
      minOrder: optionalCents,
      maxUses: optionalNumber(z.number().int().positive()),
      validUntil: z.string().trim(),
    })
    .parse(Object.fromEntries(form));
  await createPromoCode(client, {
    code: input.code,
    discount_type: input.discountType,
    // percentage: whole percent (≤ 100, DB CHECK); fixed: dollars → cents
    discount_value:
      input.discountType === 'percentage' ? Math.round(input.value) : Math.round(input.value * 100),
    min_order_cents: input.minOrder ?? 0,
    max_uses: input.maxUses,
    valid_until: input.validUntil ? `${input.validUntil}T23:59:59Z` : null,
  });
  revalidatePath('/admin/promotions');
}

export async function togglePromoAction(promoId: string, isActive: boolean): Promise<void> {
  const { client } = await requireAdminAction();
  await updatePromoCode(client, z.string().uuid().parse(promoId), { is_active: isActive });
  revalidatePath('/admin/promotions');
}
