'use server';

import { revalidatePath } from 'next/cache';
import { notFound } from 'next/navigation';
import { z } from 'zod';

import { DESK_STEPS, deskShip, deskStep, getDeskPlace } from '@repo/db/admin';

import { sendDueEmails } from '@/lib/email/send';
import { errorMessage } from '@/lib/logger';
import { sessionClient } from '@/lib/supabase/server';
import { serviceClient } from '@/lib/supabase/service';

/** D-240: a store's own steps. The database checks again that the piece is this store's (desk_step, desk_ship). */

const SAID: Record<string, string> = {
  pieces_not_picked: 'Pack every piece first.',
  invalid_tracking: 'That tracking number is too short or too long.',
  not_bought: 'Mark it bought first.',
  pickup_not_pending: 'That piece has already moved on. The list is up to date now.',
  shipment_not_open: 'That parcel has already been sent.',
};

async function run(work: (client: Awaited<ReturnType<typeof sessionClient>>) => Promise<void>): Promise<string | null> {
  const client = await sessionClient();
  if (!(await getDeskPlace(client).catch(() => null))) notFound();
  try {
    await work(client);
    return null;
  } catch (error) {
    const m = errorMessage(error);
    return Object.entries(SAID).find(([code]) => m.includes(code))?.[1] ?? 'That did not go through. Please try again.';
  } finally {
    revalidatePath('/admin/desk');
  }
}

export async function deskStepAction(pickup: string, step: string): Promise<string | null> {
  const input = z.object({ pickup: z.string().uuid(), step: z.enum(DESK_STEPS) }).parse({ pickup, step });
  return run((client) => deskStep(client, input.pickup, input.step));
}

export async function deskShipAction(shipment: string, _: string | null, form: FormData): Promise<string | null> {
  const tracking = z.string().trim().min(4).max(60).safeParse(form.get('tracking'));
  if (!tracking.success) return SAID.invalid_tracking!;
  const id = z.string().uuid().parse(shipment);
  const said = await run((client) => deskShip(client, id, tracking.data));
  // the customer's shipped email waits in the outbox: sent now, as after an admin's own click
  if (!said) await sendDueEmails(serviceClient());
  return said;
}
