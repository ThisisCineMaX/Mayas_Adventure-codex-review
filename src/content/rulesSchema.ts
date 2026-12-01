import { z } from 'zod';

/** Shared primitives and the condition/effect vocabulary. Imported by schema.ts and worldSchema.ts; imports nothing local. */

export const Id = z.string().regex(/^[a-z0-9_]+$/, 'ids are snake_case');
export const Text = z.string().min(1);
export const Hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'colours are #RRGGBB');

export const ConditionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('flag'), flag: Id }),
  z.strictObject({ type: z.literal('notFlag'), flag: Id }),
  z.strictObject({ type: z.literal('questActive'), quest: Id }),
  z.strictObject({ type: z.literal('questAt'), quest: Id, step: Id }),
  z.strictObject({ type: z.literal('questDone'), quest: Id }),
  z.strictObject({ type: z.literal('shootStars'), shoot: Id, min: z.number().int().min(0).max(3) }),
  z.strictObject({ type: z.literal('hasItem'), item: Id, count: z.number().int().min(1).optional() }),
  z.strictObject({ type: z.literal('hearts'), npc: Id, min: z.number().int().min(0).max(5) }),
  z.strictObject({ type: z.literal('rentOwed') }),
  /** Maya holds at least `min` dollars. */
  z.strictObject({ type: z.literal('money'), min: z.number().int().min(0) }),
  /** Every target shot at 1 star or better and the bonus not yet claimed. */
  z.strictObject({ type: z.literal('contractComplete'), contract: Id }),
  z.strictObject({ type: z.literal('contractClaimed'), contract: Id }),
]);
export type Condition = z.infer<typeof ConditionSchema>;

export const EffectSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('setFlag'), flag: Id }),
  z.strictObject({ type: z.literal('clearFlag'), flag: Id }),
  z.strictObject({ type: z.literal('startQuest'), quest: Id }),
  z.strictObject({ type: z.literal('startShoot'), shoot: Id }),
  z.strictObject({ type: z.literal('openShop'), shop: Id }),
  z.strictObject({ type: z.literal('addMoney'), amount: z.number().int() }),
  z.strictObject({ type: z.literal('giveItem'), item: Id, count: z.number().int().min(1).optional() }),
  z.strictObject({ type: z.literal('takeItem'), item: Id, count: z.number().int().min(1).optional() }),
  /** Whole hearts (may be negative); the state stores points. */
  z.strictObject({ type: z.literal('addHearts'), npc: Id, amount: z.number().int() }),
  z.strictObject({ type: z.literal('payRent') }),
  /** Pays the contract bonus and applies its reward; does nothing unless the contract is complete and unclaimed. */
  z.strictObject({ type: z.literal('claimContract'), contract: Id }),
]);
export type Effect = z.infer<typeof EffectSchema>;

export const Conditions = z.array(ConditionSchema).optional();
export const Effects = z.array(EffectSchema).optional();
