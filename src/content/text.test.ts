import { describe, expect, it } from 'vitest';
import { fillText } from './text';

describe('fillText', () => {
  it('replaces placeholders', () => {
    expect(fillText('{amount}$', { amount: 40 })).toBe('40$');
    expect(fillText('{a} and {b}', { a: 'x', b: 2 })).toBe('x and 2');
  });
  it('leaves unknown placeholders untouched', () => {
    expect(fillText('{amount} {who}', { amount: 1 })).toBe('1 {who}');
  });
});
