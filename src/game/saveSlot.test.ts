import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { createState } from '../systems/state';
import { clearSlot, hasSlot, loadSlot, writeSlot } from './saveSlot';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function memory(): Store {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}
const boom = (): never => {
  throw new Error('denied');
};

const db = buildContent(validRaw());
let store: Store;
beforeEach(() => {
  store = memory();
});

describe('save slot', () => {
  it('writes then loads the state', () => {
    const s = createState(db.world);
    s.money = 77;
    writeSlot(s, store);
    expect(hasSlot(store)).toBe(true);
    expect(loadSlot(db, store)).toEqual(s);
  });

  it('clearSlot empties the slot', () => {
    writeSlot(createState(db.world), store);
    clearSlot(store);
    expect(hasSlot(store)).toBe(false);
    expect(loadSlot(db, store)).toBeNull();
  });

  it('survives throwing or missing storage', () => {
    const bad: Store = { getItem: boom, setItem: boom, removeItem: boom };
    expect(loadSlot(db, bad)).toBeNull();
    expect(() => writeSlot(createState(db.world), bad)).not.toThrow();
    expect(() => clearSlot(bad)).not.toThrow();
    expect(hasSlot(bad)).toBe(false);
    expect(loadSlot(db, undefined)).toBeNull();
  });
});
