import { describe, expect, it } from 'vitest';
import { confirmAdult, isAdultConfirmed } from './ageFlag';

function memory(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}

describe('age flag', () => {
  it('is unset until confirmed, then set', () => {
    const s = memory();
    expect(isAdultConfirmed(s)).toBe(false);
    confirmAdult(s);
    expect(isAdultConfirmed(s)).toBe(true);
  });
  it('survives throwing or missing storage', () => {
    const bad = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(isAdultConfirmed(bad)).toBe(false);
    expect(() => confirmAdult(bad)).not.toThrow();
    expect(isAdultConfirmed(undefined)).toBe(false);
  });
});
