import { describe, expect, it } from 'vitest';
import { pathLength, pathPosition } from './path';

// Closed loop: (0,0) → (30,0) → (30,40) → back to (0,0). Segments 30, 40, 50.
const path = [
  { x: 0, y: 0 },
  { x: 30, y: 0 },
  { x: 30, y: 40 },
];

describe('path', () => {
  it('measures the closed loop', () => {
    expect(pathLength(path)).toBe(120);
  });

  it('pathPosition walks the loop and wraps', () => {
    expect(pathPosition(path, 0)).toEqual({ x: 0, y: 0 });
    expect(pathPosition(path, 30)).toEqual({ x: 30, y: 0 });
    expect(pathPosition(path, 50)).toEqual({ x: 30, y: 20 });
    expect(pathPosition(path, 120)).toEqual({ x: 0, y: 0 });
    // -40 wraps to 80: 10 along the 50-long diagonal from (30,40) back to (0,0).
    const p = pathPosition(path, -40);
    expect(p.x).toBeCloseTo(24, 5);
    expect(p.y).toBeCloseTo(32, 5);
  });

  it('a single-point path stays put', () => {
    expect(pathPosition([{ x: 5, y: 6 }], 99)).toEqual({ x: 5, y: 6 });
  });
});
