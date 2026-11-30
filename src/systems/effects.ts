import type { ContentDb } from '../content/registry';
import type { Effect } from '../content/schema';
import { claimContract } from './contracts';
import { updateQuests } from './quests';
import { isBetterShot } from './shoot/scoring';
import { applyStateEffect, type GameState, type Stars } from './state';

/** Things an effect asks the game to do beyond changing state. */
export type EffectRequests = { startShoot: string | null; openShop: string | null };

/** Applies effects to the state, updates quests, and returns any requests (e.g. open a shoot). */
export function applyEffects(state: GameState, effects: Effect[] | undefined, db: ContentDb): EffectRequests {
  const requests: EffectRequests = { startShoot: null, openShop: null };
  for (const effect of effects ?? []) {
    applyStateEffect(state, effect, db);
    if (effect.type === 'claimContract') claimContract(state, db, effect.contract);
    if (effect.type === 'startShoot') requests.startShoot = effect.shoot;
    if (effect.type === 'openShop') requests.openShop = effect.shop;
  }
  updateQuests(state, db);
  return requests;
}

/**
 * Stores a shoot result if it beats the previous best (more stars, then higher score), pays only the
 * improvement over the previous best's pay, then updates quests.
 */
export function recordShootResult(
  state: GameState,
  shootId: string,
  stars: Stars,
  score: number,
  db: ContentDb,
): { improved: boolean; paid: number } {
  const prev = state.shoots[shootId];
  const improved = !prev || isBetterShot({ stars, score }, { stars: prev.bestStars, score: prev.bestScore });
  let paid = 0;
  if (improved) {
    const pay = db.shoots.get(shootId)?.pay;
    paid = Math.max(0, (pay?.[stars] ?? 0) - (pay?.[prev?.bestStars ?? 0] ?? 0));
    state.shoots[shootId] = { bestStars: stars, bestScore: score };
    state.money += paid;
  }
  updateQuests(state, db);
  return { improved, paid };
}
