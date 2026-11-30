import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { checkCondition } from './conditions';
import { applyEffects } from './effects';
import { addHeartPoints, giveGift, heartsOf, recordChat } from './hearts';
import { addItem, itemCount } from './inventory';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // sam: loves coffee; truffle is a key item
  state = createState();
});

describe('gifts', () => {
  it('loved gift adds 40 and takes one item', () => {
    addItem(state, 'coffee', 2);
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'loved', points: 40 });
    expect(itemCount(state, 'coffee')).toBe(1);
    expect(state.hearts['sam']).toEqual({ points: 40, giftDay: 1, chatDay: 0 });
  });

  it('liked and neutral gifts add 15 and 5', () => {
    const sam = db.npcs.get('sam')!;
    sam.gifts = { liked: ['coffee'] };
    addItem(state, 'coffee', 1);
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'liked', points: 15 });
    state.day = 2;
    sam.gifts = {};
    addItem(state, 'coffee', 1);
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'neutral', points: 5 });
  });

  it('second gift the same day is already and takes nothing', () => {
    addItem(state, 'coffee', 2);
    giveGift(state, db, 'sam', 'coffee');
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'already', points: 0 });
    expect(itemCount(state, 'coffee')).toBe(1);
    expect(state.hearts['sam']?.points).toBe(40);
  });

  it('key items are refused as key', () => {
    addItem(state, 'truffle', 1);
    expect(giveGift(state, db, 'sam', 'truffle')).toEqual({ kind: 'key', points: 0 });
    expect(itemCount(state, 'truffle')).toBe(1);
    expect(state.hearts['sam']).toBeUndefined();
  });

  it('gift without the item is none', () => {
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'none', points: 0 });
    expect(state.hearts['sam']).toBeUndefined();
  });

  it('hated gift subtracts but never below 0', () => {
    db.npcs.get('sam')!.gifts = { hated: ['coffee'] };
    addItem(state, 'coffee', 2);
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'hated', points: 0 });
    state.hearts['sam']!.points = 30;
    state.day = 2;
    expect(giveGift(state, db, 'sam', 'coffee')).toEqual({ kind: 'hated', points: -20 });
    expect(state.hearts['sam']?.points).toBe(10);
  });
});

describe('chat and hearts', () => {
  it('chat adds 5 once per day', () => {
    expect(recordChat(state, db, 'sam')).toBe(true);
    expect(recordChat(state, db, 'sam')).toBe(false);
    expect(state.hearts['sam']?.points).toBe(5);
    state.day = 2;
    expect(recordChat(state, db, 'sam')).toBe(true);
    expect(state.hearts['sam']?.points).toBe(10);
  });

  it('hearts cap at 5', () => {
    applyEffects(state, [{ type: 'addHearts', npc: 'sam', amount: 9 }], db);
    expect(heartsOf(state, db, 'sam')).toBe(5);
    expect(state.hearts['sam']?.points).toBe(500);
    addHeartPoints(state, db, 'sam', -9999);
    expect(state.hearts['sam']?.points).toBe(0);
  });

  it('hearts condition', () => {
    const cond = { type: 'hearts', npc: 'sam', min: 1 } as const;
    state.hearts['sam'] = { points: 99, giftDay: 0, chatDay: 0 };
    expect(checkCondition(state, cond, db)).toBe(false);
    state.hearts['sam']!.points = 100;
    expect(checkCondition(state, cond, db)).toBe(true);
  });
});
