import type { ContentDb } from './registry';
import { conditionErrors, effectErrors } from './validateRules';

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
      errors.push(...conditionErrors(db, `shop ${shop.id}: stock "${entry.item}"`, entry.if));
    }
  }
  for (const contract of db.contracts.values()) {
    // `place` is checked once places exist (Task 7).
    for (const target of contract.targets) {
      if (!db.npcs.has(target)) errors.push(`contract ${contract.id}: missing NPC "${target}"`);
    }
    errors.push(...effectErrors(db, `contract ${contract.id}`, contract.reward));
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
