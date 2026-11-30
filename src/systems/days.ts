import type { ContentDb } from '../content/registry';
import { updateQuests } from './quests';
import { payRent } from './rent';
import type { GameState } from './state';

/** 0 = Monday. Day 1 is a Monday. */
export function weekday(day: number): number {
  return (((day - 1) % 7) + 7) % 7;
}

/** Advances the day, charges rent on rent days, pays what it can, then updates quests. */
export function sleep(
  state: GameState,
  db: ContentDb,
): { day: number; rentCharged: number; paid: number; owed: number } {
  const { rentAmount, rentEveryDays } = db.tuning.economy;
  state.day += 1;
  const rentCharged = (state.day - 1) % rentEveryDays === 0 ? rentAmount : 0;
  state.rentOwed += rentCharged;
  const paid = payRent(state);
  updateQuests(state, db);
  return { day: state.day, rentCharged, paid, owed: state.rentOwed };
}
