import { describe, expect, it } from 'vitest';
import { moveVector, type MoveInput } from './movement';

const none: MoveInput = { up: false, down: false, left: false, right: false };

describe('moveVector', () => {
  it('right moves at full speed and faces right', () => {
    expect(moveVector({ ...none, right: true }, 90, 'down')).toEqual({ vx: 90, vy: 0, facing: 'right', moving: true });
  });

  it('diagonal keeps the same speed and keeps facing up when already facing up', () => {
    const m = moveVector({ ...none, up: true, left: true }, 90, 'up');
    expect(Math.hypot(m.vx, m.vy)).toBeCloseTo(90, 5);
    expect(m.vx).toBeLessThan(0);
    expect(m.vy).toBeLessThan(0);
    expect(m.facing).toBe('up');
  });

  it('diagonal from an unrelated facing turns to the horizontal direction', () => {
    expect(moveVector({ ...none, up: true, left: true }, 90, 'down').facing).toBe('left');
  });

  it('opposite keys cancel and keep the facing', () => {
    expect(moveVector({ ...none, left: true, right: true }, 90, 'up')).toEqual({ vx: 0, vy: 0, facing: 'up', moving: false });
  });

  it('no keys means standing still facing the same way', () => {
    expect(moveVector(none, 90, 'left')).toEqual({ vx: 0, vy: 0, facing: 'left', moving: false });
  });

  it('a single vertical key faces that way', () => {
    expect(moveVector({ ...none, down: true }, 90, 'left').facing).toBe('down');
  });
});
