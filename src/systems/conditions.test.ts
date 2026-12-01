import { describe, expect, it } from 'vitest';
import { buildContent } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { checkCondition } from './conditions';
import { createState } from './state';

describe('money condition', () => {
  const db = buildContent(validRaw());
  it('passes when money is at least min', () => {
    const state = createState();
    expect(checkCondition(state, { type: 'money', min: 1 }, db)).toBe(false);
    state.money = 1;
    expect(checkCondition(state, { type: 'money', min: 1 }, db)).toBe(true);
    state.money = 0;
    expect(checkCondition(state, { type: 'money', min: 0 }, db)).toBe(true);
  });
});
