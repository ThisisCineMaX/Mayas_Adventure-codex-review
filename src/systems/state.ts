import type { Effect } from '../content/schema';

export type Stars = 0 | 1 | 2 | 3;

/** Everything a save file holds. Plain JSON-serializable data; systems mutate it in place. */
export type GameState = {
  flags: Record<string, true>;
  quests: Record<string, { step: number; done: boolean }>;
  shoots: Record<string, { bestStars: Stars; bestScore: number }>;
  money: number;
};

export function createState(): GameState {
  return { flags: {}, quests: {}, shoots: {}, money: 0 };
}

/** Applies one effect's state change. Requests like startShoot change no state and are ignored here. */
export function applyStateEffect(state: GameState, effect: Effect): void {
  switch (effect.type) {
    case 'setFlag':
      state.flags[effect.flag] = true;
      break;
    case 'clearFlag':
      delete state.flags[effect.flag];
      break;
    case 'startQuest':
      state.quests[effect.quest] ??= { step: 0, done: false };
      break;
    case 'addMoney':
      state.money = Math.max(0, state.money + effect.amount);
      break;
    case 'startShoot':
      break;
  }
}
