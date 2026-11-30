import { describe, expect, it } from 'vitest';
import { exitAt, insideExit, type MapExit } from './mapObjects';

const door: MapExit = { x: 192, y: 208, width: 32, height: 16, to: 'maya_flat', spawn: 'door' };

describe('insideExit', () => {
  it('counts the left and top edges as inside', () => {
    expect(insideExit(door, 192, 208)).toBe(true);
    expect(insideExit(door, 223.5, 223.5)).toBe(true);
  });

  it('counts a point on the right or bottom edge as outside', () => {
    expect(insideExit(door, 224, 210)).toBe(false);
    expect(insideExit(door, 200, 224)).toBe(false);
  });
});

describe('exitAt', () => {
  it('returns the exit holding the point, or undefined', () => {
    const other: MapExit = { ...door, x: 0, y: 0, to: 'bistro' };
    expect(exitAt([other, door], 200, 210)).toBe(door);
    expect(exitAt([other, door], 200, 224)).toBeUndefined();
  });
});
