import { z } from 'zod';
import type { ContentDb } from '../content/registry';
import type { GameState } from './state';

export const SAVE_VERSION = 1;

const Stars = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

const GameStateSchema = z.object({
  flags: z.record(z.string(), z.literal(true)),
  quests: z.record(z.string(), z.object({ step: z.number().int().min(0), done: z.boolean() })),
  shoots: z.record(z.string(), z.object({ bestStars: Stars, bestScore: z.number() })),
  money: z.number(),
  items: z.record(z.string(), z.number()),
  hearts: z.record(z.string(), z.object({ points: z.number(), giftDay: z.number(), chatDay: z.number() })),
  day: z.number(),
  rentOwed: z.number(),
  place: z.string(),
  position: z.object({ x: z.number(), y: z.number() }).nullable(),
  contracts: z.record(z.string(), z.literal('claimed')),
  nudges: z.record(z.string(), z.literal(true)),
});

const SaveSchema = z.object({ version: z.literal(SAVE_VERSION), state: GameStateSchema });

export function serializeSave(state: GameState): string {
  return JSON.stringify({ version: SAVE_VERSION, state });
}

/** Counts must be positive whole numbers; anything else is a broken entry and goes. */
function keepCounts(record: Record<string, number>, known: (id: string) => boolean): Record<string, number> {
  return keepKnown(record, (id) => known(id) && Number.isInteger(record[id]) && (record[id] ?? 0) > 0);
}

function keepKnown<T>(record: Record<string, T>, known: (id: string) => boolean): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([id]) => known(id)));
}

/** Reads a save. Anything broken or from another version gives null (start fresh); unknown items or a vanished quest step break it; other ids the content lost are dropped. */
export function parseSave(text: string | null, db: ContentDb): GameState | null {
  if (text === null) return null;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const result = SaveSchema.safeParse(json);
  if (!result.success) return null;
  const s = result.data.state;
  // Ids we cannot tell are harmless (an unknown item may have been a quest item; a quest step past the end
  // can never complete), so the save is broken rather than silently patched.
  if (Object.keys(s.items).some((id) => !db.items.has(id))) return null;
  for (const [id, q] of Object.entries(s.quests)) {
    const quest = db.quests.get(id);
    if (quest && !q.done && q.step >= quest.steps.length) return null;
  }
  const placeKnown = db.places.has(s.place);
  return {
    ...s,
    place: placeKnown ? s.place : db.world.start.place,
    position: placeKnown ? s.position : null,
    quests: keepKnown(s.quests, (id) => db.quests.has(id)),
    shoots: keepKnown(s.shoots, (id) => db.shoots.has(id)),
    items: keepCounts(s.items, (id) => db.items.has(id)),
    hearts: keepKnown(s.hearts, (id) => db.npcs.has(id)),
    contracts: keepKnown(s.contracts, (id) => db.contracts.has(id)),
    money: Math.max(0, s.money),
    rentOwed: Math.max(0, s.rentOwed),
    day: Math.max(1, Math.floor(s.day)),
  };
}
