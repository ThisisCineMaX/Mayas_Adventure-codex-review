import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { checkCondition } from './conditions';
import { sleep, weekday } from './days';
import { applyEffects } from './effects';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw());
  state = createState();
});

describe('sleep and rent', () => {
  it('day 7 -> 8 charges rent once', () => {
    state.day = 7;
    state.money = 200;
    expect(sleep(state, db)).toEqual({ day: 8, rentCharged: 150, paid: 150, owed: 0 });
    expect(state.money).toBe(50);
    expect(state.rentOwed).toBe(0);
  });

  it('broke on rent day keeps debt', () => {
    state.day = 7;
    state.money = 40;
    expect(sleep(state, db)).toEqual({ day: 8, rentCharged: 150, paid: 40, owed: 110 });
    expect(state.money).toBe(0);
  });

  it('debt is paid on a later sleep', () => {
    state.day = 7;
    state.money = 40;
    sleep(state, db);
    state.money = 120;
    expect(sleep(state, db)).toEqual({ day: 9, rentCharged: 0, paid: 110, owed: 0 });
    expect(state.money).toBe(10);
  });

  it('no charge on other days', () => {
    state.day = 3;
    state.money = 200;
    expect(sleep(state, db)).toEqual({ day: 4, rentCharged: 0, paid: 0, owed: 0 });
    expect(state.money).toBe(200);
  });
});

describe('weekday', () => {
  it('weekday(1) is 0 and weekday(8) is 0', () => {
    expect(weekday(1)).toBe(0);
    expect(weekday(8)).toBe(0);
    expect(weekday(7)).toBe(6);
  });
});

describe('payRent effect', () => {
  it('pays what it can', () => {
    state.rentOwed = 150;
    state.money = 100;
    applyEffects(state, [{ type: 'payRent' }], db);
    expect(state.money).toBe(0);
    expect(state.rentOwed).toBe(50);
  });

  it('rentOwed condition passes while in debt', () => {
    expect(checkCondition(state, { type: 'rentOwed' }, db)).toBe(false);
    state.rentOwed = 1;
    expect(checkCondition(state, { type: 'rentOwed' }, db)).toBe(true);
  });
});
