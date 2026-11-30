import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { checkCondition } from './conditions';
import { applyEffects } from './effects';
import { claimContract, contractProgress } from './contracts';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // contract c1: target sam (shoot s), bonus 150, reward truffle + flag
  state = createState();
});

describe('contracts', () => {
  it('contract completes when every target has a 1-star shoot', () => {
    expect(contractProgress(db, state, 'c1')).toEqual({ shot: 0, total: 1, complete: false, claimed: false });
    state.shoots['s'] = { bestStars: 0, bestScore: 0 };
    expect(contractProgress(db, state, 'c1').complete).toBe(false);
    state.shoots['s'] = { bestStars: 1, bestScore: 0.3 };
    expect(contractProgress(db, state, 'c1')).toEqual({ shot: 1, total: 1, complete: true, claimed: false });
  });

  it('claim pays the bonus once', () => {
    state.shoots['s'] = { bestStars: 1, bestScore: 0.3 };
    expect(claimContract(state, db, 'c1')).toEqual({ paid: 150 });
    expect(state.money).toBe(150);
    expect(state.contracts['c1']).toBe('claimed');
    expect(claimContract(state, db, 'c1')).toBeNull();
    expect(state.money).toBe(150);
    expect(contractProgress(db, state, 'c1').claimed).toBe(true);
  });

  it('claim refuses an incomplete contract', () => {
    expect(claimContract(state, db, 'c1')).toBeNull();
    expect(state.money).toBe(0);
    expect(state.contracts['c1']).toBeUndefined();
  });

  it('claim applies reward effects', () => {
    state.shoots['s'] = { bestStars: 2, bestScore: 0.7 };
    claimContract(state, db, 'c1');
    expect(state.items['truffle']).toBe(1);
    expect(state.flags['c1_reward']).toBe(true);
  });

  it('conditions and the claimContract effect follow progress', () => {
    const complete = { type: 'contractComplete', contract: 'c1' } as const;
    const claimed = { type: 'contractClaimed', contract: 'c1' } as const;
    expect(checkCondition(state, complete, db)).toBe(false);
    state.shoots['s'] = { bestStars: 1, bestScore: 0.3 };
    expect(checkCondition(state, complete, db)).toBe(true);
    expect(checkCondition(state, claimed, db)).toBe(false);
    applyEffects(state, [{ type: 'claimContract', contract: 'c1' }], db);
    expect(state.money).toBe(150);
    expect(checkCondition(state, complete, db)).toBe(false);
    expect(checkCondition(state, claimed, db)).toBe(true);
  });
});
