import type { ContentDb } from './registry';
import type { Condition, Effect } from './schema';

const missing = (where: string, kind: string, id: string) => `${where}: missing ${kind} "${id}"`;

/** Reference errors in a list of conditions (every id they name must exist). `where` prefixes each message. */
export function conditionErrors(db: ContentDb, where: string, conditions: Condition[] | undefined): string[] {
  const errors: string[] = [];
  for (const c of conditions ?? []) {
    switch (c.type) {
      case 'flag':
      case 'notFlag':
      case 'rentOwed':
      case 'money':
        break;
      case 'questActive':
      case 'questDone':
        if (!db.quests.has(c.quest)) errors.push(missing(where, 'quest', c.quest));
        break;
      case 'questAt': {
        const quest = db.quests.get(c.quest);
        if (!quest) errors.push(missing(where, 'quest', c.quest));
        else if (!quest.steps.some((s) => s.id === c.step)) errors.push(`${where}: quest "${c.quest}" has no step "${c.step}"`);
        break;
      }
      case 'shootStars':
        if (!db.shoots.has(c.shoot)) errors.push(missing(where, 'shoot', c.shoot));
        break;
      case 'hasItem':
        if (!db.items.has(c.item)) errors.push(missing(where, 'item', c.item));
        break;
      case 'hearts':
        if (!db.npcs.has(c.npc)) errors.push(missing(where, 'NPC', c.npc));
        break;
      case 'contractComplete':
      case 'contractClaimed':
        if (!db.contracts.has(c.contract)) errors.push(missing(where, 'contract', c.contract));
        break;
    }
  }
  return errors;
}

/** Reference errors in a list of effects. */
export function effectErrors(db: ContentDb, where: string, effects: Effect[] | undefined): string[] {
  const errors: string[] = [];
  for (const e of effects ?? []) {
    if (e.type === 'startQuest' && !db.quests.has(e.quest)) errors.push(missing(where, 'quest', e.quest));
    if (e.type === 'startShoot' && !db.shoots.has(e.shoot)) errors.push(missing(where, 'shoot', e.shoot));
    if (e.type === 'openShop' && !db.shops.has(e.shop)) errors.push(missing(where, 'shop', e.shop));
    if (e.type === 'addHearts' && !db.npcs.has(e.npc)) errors.push(missing(where, 'NPC', e.npc));
    if ((e.type === 'giveItem' || e.type === 'takeItem') && !db.items.has(e.item)) errors.push(missing(where, 'item', e.item));
    if (e.type === 'claimContract' && !db.contracts.has(e.contract)) errors.push(missing(where, 'contract', e.contract));
  }
  return errors;
}
