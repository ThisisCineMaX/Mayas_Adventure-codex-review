import { z } from 'zod';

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

/** Where and how a new game starts. `spawn` is the name of a spawn point in the start place. */
export const WorldSchema = z.strictObject({
  start: z.strictObject({ place: Id, spawn: z.string().min(1), money: z.number().int().min(0) }),
});
export type World = z.infer<typeof WorldSchema>;
