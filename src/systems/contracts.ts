import type { ContentDb } from '../content/registry';
import { applyStateEffect, type GameState } from './state';

export type ContractProgress = { shot: number; total: number; complete: boolean; claimed: boolean };

/** A target counts as shot when any shoot of that NPC has a best result of 1 star or more. */
export function contractProgress(db: ContentDb, state: GameState, id: string): ContractProgress {
  const targets = db.contracts.get(id)?.targets ?? [];
  const shot = targets.filter((npc) =>
    [...db.shoots.values()].some((s) => s.npc === npc && (state.shoots[s.id]?.bestStars ?? 0) >= 1),
  ).length;
  return {
    shot,
    total: targets.length,
    complete: targets.length > 0 && shot === targets.length,
    claimed: state.contracts[id] === 'claimed',
  };
}

/**
 * Pays the bonus and applies the reward once a contract is complete. Null when it is incomplete or
 * already claimed. Reward effects change state only (no quest update); `applyEffects` updates quests after.
 */
export function claimContract(state: GameState, db: ContentDb, id: string): { paid: number } | null {
  const contract = db.contracts.get(id);
  const progress = contractProgress(db, state, id);
  if (!contract || !progress.complete || progress.claimed) return null;
  state.contracts[id] = 'claimed';
  applyStateEffect(state, { type: 'addMoney', amount: contract.bonus }, db);
  for (const effect of contract.reward ?? []) applyStateEffect(state, effect, db);
  return { paid: contract.bonus };
}
