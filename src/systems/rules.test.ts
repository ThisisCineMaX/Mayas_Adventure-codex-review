import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { checkAll, checkCondition } from './conditions';
import { applyEffects, recordShootResult } from './effects';
import { updateQuests } from './quests';
import { settleShoot } from './shoot/settle';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // quest q: step a (flag a_done) → step b (shoot s ≥ 1 star)
  state = createState();
});

describe('conditions', () => {
  it('flag and notFlag', () => {
    expect(checkCondition(state, { type: 'flag', flag: 'x' }, db)).toBe(false);
    expect(checkCondition(state, { type: 'notFlag', flag: 'x' }, db)).toBe(true);
    state.flags['x'] = true;
    expect(checkCondition(state, { type: 'flag', flag: 'x' }, db)).toBe(true);
    expect(checkCondition(state, { type: 'notFlag', flag: 'x' }, db)).toBe(false);
  });

  it('questActive, questAt and questDone', () => {
    expect(checkCondition(state, { type: 'questActive', quest: 'q' }, db)).toBe(false);
    expect(checkCondition(state, { type: 'questAt', quest: 'q', step: 'a' }, db)).toBe(false);
    state.quests['q'] = { step: 1, done: false };
    expect(checkCondition(state, { type: 'questActive', quest: 'q' }, db)).toBe(true);
    expect(checkCondition(state, { type: 'questAt', quest: 'q', step: 'b' }, db)).toBe(true);
    expect(checkCondition(state, { type: 'questAt', quest: 'q', step: 'a' }, db)).toBe(false);
    expect(checkCondition(state, { type: 'questDone', quest: 'q' }, db)).toBe(false);
    state.quests['q'] = { step: 1, done: true };
    expect(checkCondition(state, { type: 'questDone', quest: 'q' }, db)).toBe(true);
    expect(checkCondition(state, { type: 'questActive', quest: 'q' }, db)).toBe(false);
    expect(checkCondition(state, { type: 'questAt', quest: 'q', step: 'b' }, db)).toBe(false);
  });

  it('shootStars', () => {
    expect(checkCondition(state, { type: 'shootStars', shoot: 's', min: 0 }, db)).toBe(false);
    state.shoots['s'] = { bestStars: 2, bestScore: 0.7 };
    expect(checkCondition(state, { type: 'shootStars', shoot: 's', min: 2 }, db)).toBe(true);
    expect(checkCondition(state, { type: 'shootStars', shoot: 's', min: 3 }, db)).toBe(false);
  });

  it('checkAll is true for undefined or empty and needs every condition', () => {
    expect(checkAll(state, undefined, db)).toBe(true);
    expect(checkAll(state, [], db)).toBe(true);
    state.flags['x'] = true;
    expect(checkAll(state, [{ type: 'flag', flag: 'x' }, { type: 'flag', flag: 'y' }], db)).toBe(false);
  });
});

describe('effects', () => {
  it('setFlag twice leaves one flag; clearFlag on an unset flag is fine', () => {
    applyEffects(state, [{ type: 'setFlag', flag: 'x' }, { type: 'setFlag', flag: 'x' }], db);
    expect(Object.keys(state.flags)).toEqual(['x']);
    applyEffects(state, [{ type: 'clearFlag', flag: 'nope' }, { type: 'clearFlag', flag: 'x' }], db);
    expect(state.flags).toEqual({});
  });

  it('startQuest starts at step 0 and a second startQuest does not reset progress', () => {
    applyEffects(state, [{ type: 'startQuest', quest: 'q' }], db);
    expect(state.quests['q']).toEqual({ step: 0, done: false });
    state.quests['q'] = { step: 1, done: false };
    applyEffects(state, [{ type: 'startQuest', quest: 'q' }], db);
    expect(state.quests['q']).toEqual({ step: 1, done: false });
  });

  it('startShoot is returned as a request and changes no state', () => {
    const before = structuredClone(state);
    expect(applyEffects(state, [{ type: 'startShoot', shoot: 's' }], db)).toEqual({ startShoot: 's', openShop: null });
    expect(state).toEqual(before);
    expect(applyEffects(state, undefined, db)).toEqual({ startShoot: null, openShop: null });
  });
});

describe('quest tracker', () => {
  it('advances a → b and applies onComplete; finishing b marks the quest done', () => {
    applyEffects(state, [{ type: 'startQuest', quest: 'q' }], db);
    applyEffects(state, [{ type: 'setFlag', flag: 'a_done' }], db);
    expect(state.quests['q']).toEqual({ step: 1, done: false });
    expect(state.flags['after_a']).toBe(true);
    recordShootResult(state, 's', 1, 0.5, db);
    expect(state.quests['q']?.done).toBe(true);
  });

  it('chains two steps completed by the same state change', () => {
    state.flags['a_done'] = true;
    state.shoots['s'] = { bestStars: 1, bestScore: 0.5 };
    applyEffects(state, [{ type: 'startQuest', quest: 'q' }], db);
    expect(state.quests['q']?.done).toBe(true);
    expect(state.flags['after_a']).toBe(true);
  });

  it('leaves quests that were never started alone', () => {
    state.flags['a_done'] = true;
    updateQuests(state, db);
    expect(state.quests).toEqual({});
  });
});

describe('money', () => {
  it('addMoney adds and never goes below 0', () => {
    expect(state.money).toBe(0);
    applyEffects(state, [{ type: 'addMoney', amount: 30 }], db);
    expect(state.money).toBe(30);
    applyEffects(state, [{ type: 'addMoney', amount: -100 }], db);
    expect(state.money).toBe(0);
  });
});

describe('recordShootResult pay', () => {
  it('pays only the improvement', () => {
    expect(recordShootResult(state, 's', 1, 0.5, db)).toEqual({ improved: true, paid: 40 });
    expect(recordShootResult(state, 's', 3, 0.9, db)).toEqual({ improved: true, paid: 160 });
    expect(state.money).toBe(200);
    expect(recordShootResult(state, 's', 2, 0.7, db)).toEqual({ improved: false, paid: 0 });
    expect(state.money).toBe(200);
  });

  it('a 0-star first result is stored but pays nothing', () => {
    expect(recordShootResult(state, 's', 0, 0, db)).toEqual({ improved: true, paid: 0 });
    expect(state.money).toBe(0);
  });

  it('a better score at equal stars improves without paying', () => {
    recordShootResult(state, 's', 2, 0.6, db);
    expect(recordShootResult(state, 's', 2, 0.7, db)).toEqual({ improved: true, paid: 0 });
    expect(state.money).toBe(90);
  });
});

describe('recordShootResult', () => {
  it('recordShootResult keeps the best', () => {
    recordShootResult(state, 's', 2, 0.7, db);
    recordShootResult(state, 's', 1, 0.4, db);
    expect(state.shoots['s']).toEqual({ bestStars: 2, bestScore: 0.7 });
    recordShootResult(state, 's', 3, 0.9, db);
    expect(state.shoots['s']).toEqual({ bestStars: 3, bestScore: 0.9 });
  });

  it('a 0-star result with a higher score never replaces a 1-star one', () => {
    recordShootResult(state, 's', 1, 0.43, db);
    recordShootResult(state, 's', 0, 0.5, db);
    expect(state.shoots['s']).toEqual({ bestStars: 1, bestScore: 0.43 });
  });
});

describe('settleShoot', () => {
  it('pays exactly once', () => {
    const best = { stars: 3 as const, total: 0.9 };
    expect(settleShoot(state, db, 's', best)).toMatchObject({ improved: true, paid: 200 });
    expect(settleShoot(state, db, 's', best)).toMatchObject({ improved: false, paid: 0 });
    expect(state.money).toBe(200);
  });

  it('a worse retake is honest: +0, best kept', () => {
    settleShoot(state, db, 's', { stars: 2, total: 0.7 });
    expect(settleShoot(state, db, 's', { stars: 1, total: 0.5 })).toMatchObject({ improved: false, paid: 0 });
    expect(state.money).toBe(90);
    expect(state.shoots['s']).toEqual({ bestStars: 2, bestScore: 0.7 });
  });

  it("returns the developed image and the reviewer's line for the stars", () => {
    expect(settleShoot(state, db, 's', { stars: 2, total: 0.7 })).toMatchObject({ stars: 2, image: 'reveal_2', review: 'two' });
    expect(settleShoot(createState(), db, 's', { stars: 0, total: 0 })).toMatchObject({ stars: 0, image: null, review: 'zero' });
  });
});
