import { z } from 'zod';
import { ConditionSchema } from './schema'; // lazy use below: schema.ts re-exports this file (import cycle)

/** Standalone content schemas added in Phase B. Re-exported from schema.ts. */

const Id = z.string().regex(/^[a-z0-9_]+$/, 'ids are snake_case');

const Text = z.string().min(1);
const Hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'colours are #RRGGBB');

/** An inventory item. `icon` is an image key; `key` items can never be gifted or sold. */
export const ItemSchema = z.strictObject({
  id: Id,
  name: Text,
  description: Text,
  icon: Id,
  tint: Hex.optional(),
  price: z.number().int().min(0).optional(),
  key: z.boolean().optional(),
});
export type Item = z.infer<typeof ItemSchema>;

/** A shop's stock. An entry's `price` overrides the item's; `if` hides the entry until it passes. */
export const ShopSchema = z.strictObject({
  id: Id,
  name: Text,
  stock: z
    .array(z.strictObject({ item: Id, price: z.number().int().min(0).optional(), if: z.array(z.lazy(() => ConditionSchema)).optional() }))
    .min(1),
});
export type Shop = z.infer<typeof ShopSchema>;

/** Where and how a new game starts. `spawn` is the name of a spawn point in the start place. */
export const WorldSchema = z.strictObject({
  start: z.strictObject({ place: Id, spawn: z.string().min(1), money: z.number().int().min(0) }),
});
export type World = z.infer<typeof WorldSchema>;
