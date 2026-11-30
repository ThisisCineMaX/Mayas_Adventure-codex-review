import type { ContentDb } from '../content/registry';
import type { Effect } from '../content/schema';
import { updateQuests } from './quests';
import { isBetterShot } from './shoot/scoring';
import { applyStateEffect, type GameState, type Stars } from './state';

/** Things an effect asks the game to do beyond changing state. */
export type EffectRequests = { startShoot: string | null };

/** Applies effects to the state, updates quests, and returns any requests (e.g. open a shoot). */
export function applyEffects(state: GameState, effects: Effect[] | undefined, db: ContentDb): EffectRequests {
  const requests: EffectRequests = { startShoot: null };
  for (const effect of effects ?? []) {
    applyStateEffect(state, effect);
    if (effect.type === 'startShoot') requests.startShoot = effect.shoot;
  }
  updateQuests(state, db);
  return requests;
}

/** Stores a shoot result if it beats the previous best (more stars, then higher score), then updates quests. */
export function recordShootResult(state: GameState, shootId: string, stars: Stars, score: number, db: ContentDb): void {
  const prev = state.shoots[shootId];
  if (!prev || isBetterShot({ stars, score }, { stars: prev.bestStars, score: prev.bestScore })) {
    state.shoots[shootId] = { bestStars: stars, bestScore: score };
  }
  updateQuests(state, db);
}
