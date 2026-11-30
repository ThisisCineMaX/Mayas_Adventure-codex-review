import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { boardCards, buyNudge } from './board';
import { applyEffects } from './effects';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // quest q step a has a nudge, step b has none; hintPrice 10
  state = createState(db.world); // money 25
});

describe('scandal board', () => {
  it('board lists the unclaimed contract then active quests', () => {
    applyEffects(state, [{ type: 'startQuest', quest: 'q' }], db);
    const cards = boardCards(db, state);
    expect(cards.map((c) => c.kind)).toEqual(['contract', 'quest']);
    expect(cards[0]).toMatchObject({ contractId: 'c1', title: 'Old Harbor', shot: 0, total: 1, complete: false });
    expect(cards[1]).toMatchObject({ questId: 'q', giver: 'sam', hint: 'Do a.', nudge: null, nudgeAvailable: true });
  });

  it('board hides done quests and claimed contracts', () => {
    state.quests['q'] = { step: 1, done: true };
    state.contracts['c1'] = 'claimed';
    expect(boardCards(db, state)).toEqual([]);
  });

  it('buyNudge charges once and reveals the nudge', () => {
    state.quests['q'] = { step: 0, done: false };
    expect(buyNudge(state, db, 'q')).toBe('ok');
    expect(state.money).toBe(15);
    expect(state.nudges['q:a']).toBe(true);
    expect(buyNudge(state, db, 'q')).toBe('none');
    expect(state.money).toBe(15);
    const card = boardCards(db, state).find((c) => c.kind === 'quest');
    expect(card).toMatchObject({ nudge: 'Look closer at a.', nudgeAvailable: false });
  });

  it("buyNudge when broke returns 'money'", () => {
    state.quests['q'] = { step: 0, done: false };
    state.money = 9;
    expect(buyNudge(state, db, 'q')).toBe('money');
    expect(state.money).toBe(9);
    expect(state.nudges['q:a']).toBeUndefined();
  });

  it("buyNudge on a step without a nudge returns 'none'", () => {
    state.quests['q'] = { step: 1, done: false };
    expect(buyNudge(state, db, 'q')).toBe('none');
    expect(state.money).toBe(25);
  });
});
