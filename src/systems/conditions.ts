import type { ContentDb } from '../content/registry';
import type { Condition } from '../content/schema';
import { contractProgress } from './contracts';
import { heartsOf } from './hearts';
import { itemCount } from './inventory';
import type { GameState } from './state';

export function checkCondition(state: GameState, cond: Condition, db: ContentDb): boolean {
  switch (cond.type) {
    case 'flag':
      return state.flags[cond.flag] === true;
    case 'notFlag':
      return state.flags[cond.flag] !== true;
    case 'questActive': {
      const q = state.quests[cond.quest];
      return q !== undefined && !q.done;
    }
    case 'questAt': {
      const q = state.quests[cond.quest];
      if (!q || q.done) return false;
      return db.quests.get(cond.quest)?.steps[q.step]?.id === cond.step;
    }
    case 'questDone':
      return state.quests[cond.quest]?.done === true;
    case 'shootStars': {
      const result = state.shoots[cond.shoot];
      return result !== undefined && result.bestStars >= cond.min;
    }
    case 'hasItem':
      return itemCount(state, cond.item) >= (cond.count ?? 1);
    case 'hearts':
      return heartsOf(state, db, cond.npc) >= cond.min;
    case 'rentOwed':
      return state.rentOwed > 0;
    case 'money':
      return state.money >= cond.min;
    case 'contractComplete': {
      const p = contractProgress(db, state, cond.contract);
      return p.complete && !p.claimed;
    }
    case 'contractClaimed':
      return contractProgress(db, state, cond.contract).claimed;
  }
}

/** True when every condition passes. No conditions means true. */
export function checkAll(state: GameState, conds: Condition[] | undefined, db: ContentDb): boolean {
  return (conds ?? []).every((c) => checkCondition(state, c, db));
}
