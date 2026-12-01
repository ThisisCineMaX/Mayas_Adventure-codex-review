import type { ContentDb } from '../content/registry';
import { contractProgress } from './contracts';
import { updateQuests } from './quests';
import type { GameState } from './state';

export type BoardCard =
  | { kind: 'quest'; questId: string; title: string; giver: string; hint: string; nudge: string | null; nudgeAvailable: boolean }
  | { kind: 'contract'; contractId: string; title: string; shot: number; total: number; complete: boolean };

const nudgeKey = (questId: string, stepId: string) => `${questId}:${stepId}`;

/** What the scandal board shows: unclaimed contracts first, then active quests in the order they started. */
export function boardCards(db: ContentDb, state: GameState): BoardCard[] {
  const cards: BoardCard[] = [];
  for (const contract of db.contracts.values()) {
    const p = contractProgress(db, state, contract.id);
    if (p.claimed) continue;
    cards.push({ kind: 'contract', contractId: contract.id, title: contract.title, shot: p.shot, total: p.total, complete: p.complete });
  }
  for (const [questId, progress] of Object.entries(state.quests)) {
    const quest = db.quests.get(questId);
    const step = quest?.steps[progress.step];
    if (!quest || !step || progress.done) continue;
    const bought = state.nudges[nudgeKey(questId, step.id)] === true;
    cards.push({
      kind: 'quest',
      questId,
      title: quest.title,
      giver: quest.giver,
      hint: step.hint,
      nudge: bought ? (step.nudge ?? null) : null,
      nudgeAvailable: step.nudge !== undefined && !bought,
    });
  }
  return cards;
}

/** Buys the nudge for a quest's current step. 'none' when there is nothing to buy; 'money' when Maya cannot afford it. */
export function buyNudge(state: GameState, db: ContentDb, questId: string): 'ok' | 'money' | 'none' {
  const progress = state.quests[questId];
  const step = progress && !progress.done ? db.quests.get(questId)?.steps[progress.step] : undefined;
  if (!step || step.nudge === undefined) return 'none';
  const key = nudgeKey(questId, step.id);
  if (state.nudges[key]) return 'none';
  const price = db.tuning.economy.hintPrice;
  if (state.money < price) return 'money';
  state.money -= price;
  state.nudges[key] = true;
  updateQuests(state, db);
  return 'ok';
}
