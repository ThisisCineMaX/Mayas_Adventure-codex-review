import { describe, expect, it } from 'vitest';
import { PressLatch } from './pressLatch';

describe('PressLatch', () => {
  it('remembers a press until it is consumed once', () => {
    const latch = new PressLatch();
    latch.onKeyDown('SPACE', false);
    expect(latch.consume('SPACE')).toBe(true);
    expect(latch.consume('SPACE')).toBe(false);
  });

  it('ignores auto-repeat from a held key', () => {
    const latch = new PressLatch();
    latch.onKeyDown('SPACE', true);
    expect(latch.consume('SPACE')).toBe(false);
  });

  it('consumeAny checks several keys and clears all of them', () => {
    const latch = new PressLatch();
    latch.onKeyDown('E', false);
    latch.onKeyDown('SPACE', false);
    expect(latch.consumeAny('SPACE', 'E')).toBe(true);
    expect(latch.consume('E')).toBe(false);
  });

  it('clear forgets every pending press', () => {
    const latch = new PressLatch();
    latch.onKeyDown('UP', false);
    latch.clear();
    expect(latch.consume('UP')).toBe(false);
  });
});
