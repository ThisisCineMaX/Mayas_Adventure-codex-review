import type { ContentDb } from '../content/registry';
import type { Item } from '../content/schema';
import { checkAll } from './conditions';
import { addItem } from './inventory';
import { updateQuests } from './quests';
import type { GameState } from './state';

export type ShopEntry = { item: Item; price: number };

/** What the shop sells right now: entries whose `if` passes. Price = entry price, else the item's. */
export function shopStock(db: ContentDb, state: GameState, shopId: string): ShopEntry[] {
  const stock: ShopEntry[] = [];
  for (const entry of db.shops.get(shopId)?.stock ?? []) {
    const item = db.items.get(entry.item);
    const price = entry.price ?? item?.price;
    if (!item || price === undefined || !checkAll(state, entry.if, db)) continue;
    stock.push({ item, price });
  }
  return stock;
}

/** Buys one item: takes the money and gives the item, or changes nothing and says why. */
export function buy(
  state: GameState,
  db: ContentDb,
  shopId: string,
  itemId: string,
): { ok: true; price: number } | { ok: false; reason: 'money' | 'notStocked' } {
  const entry = shopStock(db, state, shopId).find((s) => s.item.id === itemId);
  if (!entry) return { ok: false, reason: 'notStocked' };
  if (state.money < entry.price) return { ok: false, reason: 'money' };
  state.money -= entry.price;
  addItem(state, itemId, 1);
  updateQuests(state, db);
  return { ok: true, price: entry.price };
}
