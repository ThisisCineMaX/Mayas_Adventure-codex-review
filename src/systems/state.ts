import type { ContentDb } from '../content/registry';
import type { Effect, World } from '../content/schema';
import { payRent } from './rent';
import { addHeartPoints } from './hearts';
import { addItem, removeItem } from './inventory';

export type Stars = 0 | 1 | 2 | 3;

export type Hearts = { points: number; giftDay: number; chatDay: number };

/** Everything a save file holds. Plain JSON-serializable data; systems mutate it in place. */
export type GameState = {
  flags: Record<string, true>;
  quests: Record<string, { step: number; done: boolean }>;
  shoots: Record<string, { bestStars: Stars; bestScore: number }>;
  money: number;
  items: Record<string, number>;
  hearts: Record<string, Hearts>;
  day: number;
  rentOwed: number;
  place: string;
  position: { x: number; y: number } | null;
  contracts: Record<string, 'claimed'>;
  /** Hints already bought, keyed "<quest>:<step>". */
  nudges: Record<string, true>;
};

/** A fresh game. Without a world (tests) the place is empty and money is 0. */
export function createState(world?: World): GameState {
  return {
    flags: {},
    quests: {},
    shoots: {},
    money: world?.start.money ?? 0,
    items: {},
    hearts: {},
    day: 1,
    rentOwed: 0,
    place: world?.start.place ?? '',
    position: null,
    contracts: {},
    nudges: {},
  };
}

/** Applies one effect's state change. Requests like startShoot and openShop change no state and are ignored here. */
export function applyStateEffect(state: GameState, effect: Effect, db: ContentDb): void {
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
    case 'giveItem':
      addItem(state, effect.item, effect.count ?? 1);
      break;
    case 'takeItem':
      removeItem(state, effect.item, effect.count ?? 1);
      break;
    case 'addHearts':
      addHeartPoints(state, db, effect.npc, effect.amount * db.tuning.hearts.pointsPerHeart);
      break;
    case 'payRent':
      payRent(state);
      break;
    case 'startShoot':
    case 'openShop':
    case 'claimContract': // needs the contract rules: handled by applyEffects (effects.ts)
      break;
  }
}
