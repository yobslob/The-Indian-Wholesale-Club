import { z } from 'zod';

import { unwrap, type IwcClient } from '../client';

/**
 * D-240: a state store's desk. The store's own signed-in client; the database decides who that is (place_staff, a
 * confirmed email) and answers only that store's shipments, with no price in them.
 */

const deskPlaceSchema = z.object({ city: z.string(), carrier: z.string() }).nullable();
export async function getDeskPlace(client: IwcClient): Promise<z.infer<typeof deskPlaceSchema>> {
  return deskPlaceSchema.parse(unwrap(await client.rpc('desk_place', undefined, { get: true })));
}

const addressSchema = z.record(z.unknown());
const deskOrdersSchema = z.array(
  z.object({
    shipment_id: z.string().uuid(),
    order_number: z.string(),
    seq: z.number().int(),
    ordered_at: z.string(),
    food: z.boolean(),
    status: z.enum(['open', 'shipped']),
    tracking_number: z.string().nullable(),
    arrive_by: z.string().nullable(),
    address: addressSchema.nullable(),
    pieces: z.array(
      z.object({
        pickup_id: z.string().uuid(),
        name: z.string(),
        label: z.string(),
        quantity: z.number().int(),
        item_url: z.string().nullable(),
        image_path: z.string().nullable(),
        problem: z.string().nullable(),
        step: z.enum(['to_buy', 'bought', 'packed']),
      }),
    ),
  }),
);
export type DeskOrder = z.infer<typeof deskOrdersSchema>[number];
export async function listDeskOrders(client: IwcClient): Promise<DeskOrder[]> {
  return deskOrdersSchema.parse(unwrap(await client.rpc('desk_orders', undefined, { get: true })));
}

export const DESK_STEPS = ['bought', 'to_buy', 'packed', 'missing'] as const;
export async function deskStep(client: IwcClient, pickup: string, step: (typeof DESK_STEPS)[number]): Promise<void> {
  unwrap(await client.rpc('desk_step', { p_pickup: pickup, p_step: step }));
}

export async function deskShip(client: IwcClient, shipment: string, tracking: string): Promise<void> {
  unwrap(await client.rpc('desk_ship', { p_shipment: shipment, p_tracking: tracking }));
}
