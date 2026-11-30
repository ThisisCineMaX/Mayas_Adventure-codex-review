import type { ContentDb } from './registry';

/** Cross-reference checks for the Phase B content (items, and later shops, contracts and places). */
export function findWorldReferenceErrors(db: ContentDb): string[] {
  const errors: string[] = [];
  for (const item of db.items.values()) {
    if (!(item.icon in db.assets.images)) {
      errors.push(`item ${item.id}: icon "${item.icon}" is not in assets.images`);
    }
  }
  for (const shop of db.shops.values()) {
    for (const entry of shop.stock) {
      const item = db.items.get(entry.item);
      if (!item) errors.push(`shop ${shop.id}: stock names missing item "${entry.item}"`);
      else if ((entry.price ?? item.price) === undefined) errors.push(`shop ${shop.id}: item "${entry.item}" has no price`);
    }
  }
  for (const npc of db.npcs.values()) {
    for (const [kind, ids] of Object.entries(npc.gifts ?? {})) {
      for (const id of ids) {
        if (!db.items.has(id)) errors.push(`npc ${npc.id}: gifts.${kind} names missing item "${id}"`);
      }
    }
  }
  return errors;
}
