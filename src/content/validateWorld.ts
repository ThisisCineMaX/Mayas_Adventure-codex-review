import type { ContentDb } from './registry';
import { conditionErrors, effectErrors } from './validateRules';

/** Effects the contract reward handler does not run. */
const IGNORED_IN_REWARD = new Set(['startShoot', 'openShop', 'claimContract']);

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
    if (!db.places.has(contract.place)) errors.push(`contract ${contract.id}: missing place "${contract.place}"`);
    for (const target of contract.targets) {
      if (!db.npcs.has(target)) errors.push(`contract ${contract.id}: missing NPC "${target}"`);
    }
    for (const target of contract.targets) {
      if (db.npcs.has(target) && ![...db.shoots.values()].some((s) => s.npc === target)) {
        errors.push(`contract ${contract.id}: target "${target}" has no shoot, so the contract could never be completed`);
      }
    }
    for (const effect of contract.reward ?? []) {
      if (IGNORED_IN_REWARD.has(effect.type)) {
        errors.push(`contract ${contract.id}: reward may not use "${effect.type}" (it would be ignored)`);
      }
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
