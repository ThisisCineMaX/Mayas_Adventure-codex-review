import type { ContentDb } from '../content/registry';
import { checkAll } from './conditions';
import { applyStateEffect, type GameState } from './state';

/**
 * Advances every active quest whose current step's conditions pass, applying each step's
 * onComplete effects. Repeats until nothing changes, so one state change can finish several steps.
 */
export function updateQuests(state: GameState, db: ContentDb): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (const [questId, progress] of Object.entries(state.quests)) {
      if (progress.done) continue;
      const step = db.quests.get(questId)?.steps[progress.step];
      if (!step || !checkAll(state, step.completeWhen, db)) continue;
      for (const effect of step.onComplete ?? []) applyStateEffect(state, effect, db);
      const stepCount = db.quests.get(questId)?.steps.length ?? 0;
      if (progress.step + 1 >= stepCount) progress.done = true;
      else progress.step += 1;
      changed = true;
    }
  }
}
