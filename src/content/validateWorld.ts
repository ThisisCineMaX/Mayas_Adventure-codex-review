import type { ContentDb } from './registry';

/** Cross-reference checks for the Phase B content (items, and later shops, contracts and places). */
export function findWorldReferenceErrors(db: ContentDb): string[] {
  const errors: string[] = [];
  for (const item of db.items.values()) {
    if (!(item.icon in db.assets.images)) {
      errors.push(`item ${item.id}: icon "${item.icon}" is not in assets.images`);
    }
  }
  return errors;
}
