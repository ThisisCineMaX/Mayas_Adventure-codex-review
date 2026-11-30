import { z } from 'zod';
import { Conditions, Effects, Hex, Id, Text } from './rulesSchema';

/** Standalone content schemas added in Phase B. Re-exported from schema.ts. */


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
    .array(z.strictObject({ item: Id, price: z.number().int().min(0).optional(), if: Conditions }))
    .min(1),
});
export type Shop = z.infer<typeof ShopSchema>;

/** Where and how a new game starts. `spawn` is the name of a spawn point in the start place. */
export const WorldSchema = z.strictObject({
  start: z.strictObject({ place: Id, spawn: z.string().min(1), money: z.number().int().min(0) }),
});
export type World = z.infer<typeof WorldSchema>;

/** Glorp's job for a place: shoot every target at 1 star or better, then claim `bonus` and the optional `reward`. */
export const ContractSchema = z.strictObject({
  id: Id,
  place: Id,
  title: Text,
  targets: z.array(Id).min(1),
  bonus: z.number().int().min(0),
  reward: Effects,
});
export type Contract = z.infer<typeof ContractSchema>;

/** A place Maya can be in: `map` is the tilemap key in assets.json. */
export const PlaceSchema = z.strictObject({
  id: Id,
  name: Text,
  map: Id,
  kind: z.enum(['outdoor', 'interior']),
});
export type Place = z.infer<typeof PlaceSchema>;
