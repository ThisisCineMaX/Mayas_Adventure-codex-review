import type { ContentDb } from '../content/registry';
import { itemCount, removeItem } from './inventory';
import { updateQuests } from './quests';
import type { GameState, Hearts } from './state';

export type GiftResult = {
  kind: 'loved' | 'liked' | 'neutral' | 'hated' | 'already' | 'key' | 'none';
  /** Points actually applied after clamping. */
  points: number;
};

function entry(state: GameState, npcId: string): Hearts {
  return (state.hearts[npcId] ??= { points: 0, giftDay: 0, chatDay: 0 });
}

/** Whole hearts earned with an NPC (0 to the cap). */
export function heartsOf(state: GameState, db: ContentDb, npcId: string): number {
  const { pointsPerHeart, max } = db.tuning.hearts;
  return Math.min(max, Math.floor((state.hearts[npcId]?.points ?? 0) / pointsPerHeart));
}

/** Adds (or subtracts) points, clamped to 0 .. max hearts. Returns the points actually applied. */
export function addHeartPoints(state: GameState, db: ContentDb, npcId: string, points: number): number {
  const { pointsPerHeart, max } = db.tuning.hearts;
  const h = entry(state, npcId);
  const next = Math.min(max * pointsPerHeart, Math.max(0, h.points + points));
  const applied = next - h.points;
  h.points = next;
  return applied;
}

/** Talking earns chat points once per day. True when points were added today. */
export function recordChat(state: GameState, db: ContentDb, npcId: string): boolean {
  if (state.hearts[npcId]?.chatDay === state.day) return false;
  entry(state, npcId).chatDay = state.day;
  addHeartPoints(state, db, npcId, db.tuning.hearts.chat);
  updateQuests(state, db);
  return true;
}

/** Gives one item as a gift: refused for missing or key items and after today's gift. */
export function giveGift(state: GameState, db: ContentDb, npcId: string, itemId: string): GiftResult {
  if (itemCount(state, itemId) < 1) return { kind: 'none', points: 0 };
  if (db.items.get(itemId)?.key) return { kind: 'key', points: 0 };
  if (state.hearts[npcId]?.giftDay === state.day) return { kind: 'already', points: 0 };
  const gifts = db.npcs.get(npcId)?.gifts;
  const t = db.tuning.hearts;
  const kind = gifts?.loved?.includes(itemId)
    ? 'loved'
    : gifts?.liked?.includes(itemId)
      ? 'liked'
      : gifts?.hated?.includes(itemId)
        ? 'hated'
        : 'neutral';
  removeItem(state, itemId, 1);
  entry(state, npcId).giftDay = state.day;
  const points = addHeartPoints(state, db, npcId, t[kind]);
  updateQuests(state, db);
  return { kind, points };
}
