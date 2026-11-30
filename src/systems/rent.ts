import type { GameState } from './state';

/** Pays as much of the rent debt as money allows. Returns the amount paid. */
export function payRent(state: GameState): number {
  const paid = Math.min(state.money, state.rentOwed);
  state.money -= paid;
  state.rentOwed -= paid;
  return paid;
}
