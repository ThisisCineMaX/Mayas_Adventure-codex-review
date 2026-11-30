import type { ContentDb } from '../content/registry';
import type { Item } from '../content/schema';
import type { GameState } from './state';

export function itemCount(state: GameState, itemId: string): number {
  return state.items[itemId] ?? 0;
}

export function addItem(state: GameState, itemId: string, n: number): void {
  if (n <= 0) return;
  state.items[itemId] = itemCount(state, itemId) + n;
}

/** Removes at most what exists and returns how many were removed. The key is deleted at 0. */
export function removeItem(state: GameState, itemId: string, n: number): number {
  const taken = Math.min(Math.max(0, n), itemCount(state, itemId));
  if (taken === 0) return 0;
  const left = itemCount(state, itemId) - taken;
  if (left > 0) state.items[itemId] = left;
  else delete state.items[itemId];
  return taken;
}

/** Items held, in content order, skipping zero counts. */
export function inventoryList(state: GameState, db: ContentDb): { item: Item; count: number }[] {
  const list: { item: Item; count: number }[] = [];
  for (const item of db.items.values()) {
    const count = itemCount(state, item.id);
    if (count > 0) list.push({ item, count });
  }
  return list;
}
