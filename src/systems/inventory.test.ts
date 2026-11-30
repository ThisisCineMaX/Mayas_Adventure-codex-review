import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { checkCondition } from './conditions';
import { applyEffects } from './effects';
import { addItem, inventoryList, itemCount, removeItem } from './inventory';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // items: coffee, truffle (in that order)
  state = createState();
});

describe('inventory', () => {
  it('adds and counts items', () => {
    addItem(state, 'coffee', 2);
    addItem(state, 'coffee', 1);
    expect(itemCount(state, 'coffee')).toBe(3);
    expect(itemCount(state, 'truffle')).toBe(0);
  });

  it('removeItem takes at most what exists and deletes the key at 0', () => {
    addItem(state, 'coffee', 1);
    expect(removeItem(state, 'coffee', 3)).toBe(1);
    expect(itemCount(state, 'coffee')).toBe(0);
    expect('coffee' in state.items).toBe(false);
    expect(removeItem(state, 'coffee', 1)).toBe(0);
  });

  it('takeItem never goes below zero', () => {
    addItem(state, 'coffee', 1);
    applyEffects(state, [{ type: 'takeItem', item: 'coffee', count: 3 }], db);
    expect(itemCount(state, 'coffee')).toBe(0);
    expect('coffee' in state.items).toBe(false);
  });

  it('giveItem defaults to one', () => {
    applyEffects(state, [{ type: 'giveItem', item: 'coffee' }], db);
    applyEffects(state, [{ type: 'giveItem', item: 'coffee', count: 2 }], db);
    expect(itemCount(state, 'coffee')).toBe(3);
  });

  it('hasItem respects count', () => {
    addItem(state, 'coffee', 2);
    expect(checkCondition(state, { type: 'hasItem', item: 'coffee' }, db)).toBe(true);
    expect(checkCondition(state, { type: 'hasItem', item: 'coffee', count: 2 }, db)).toBe(true);
    expect(checkCondition(state, { type: 'hasItem', item: 'coffee', count: 3 }, db)).toBe(false);
    expect(checkCondition(state, { type: 'hasItem', item: 'truffle' }, db)).toBe(false);
  });

  it('inventoryList skips zero counts and keeps content order', () => {
    state.items['truffle'] = 1;
    state.items['coffee'] = 4;
    state.items['ghost'] = 0;
    const list = inventoryList(state, db);
    expect(list.map((e) => [e.item.id, e.count])).toEqual([['coffee', 4], ['truffle', 1]]);
    delete state.items['coffee'];
    expect(inventoryList(state, db).map((e) => e.item.id)).toEqual(['truffle']);
  });
});
