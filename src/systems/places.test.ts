import { describe, expect, it } from 'vitest';
import { arrivalPoint, enterPlace } from './places';
import { createState } from './state';

const spawns = new Map([
  ['player', { x: 232, y: 286 }],
  ['maya_door', { x: 200, y: 254 }],
]);
const saved = { x: 10, y: 20 };

describe('arrivalPoint', () => {
  it('a named spawn beats a saved position', () => {
    expect(arrivalPoint(spawns, 'maya_door', saved, 'player')).toEqual({ x: 200, y: 254 });
  });

  it('uses the saved position when no spawn is named', () => {
    expect(arrivalPoint(spawns, undefined, saved, 'player')).toEqual(saved);
  });

  it('uses the start spawn when there is no saved position', () => {
    expect(arrivalPoint(spawns, undefined, null, 'player')).toEqual({ x: 232, y: 286 });
  });

  it('uses the first spawn when the map lacks the start spawn (a hand-edited save)', () => {
    const interior = new Map([['door', { x: 152, y: 158 }]]);
    expect(arrivalPoint(interior, undefined, null, 'player')).toEqual({ x: 152, y: 158 });
  });

  it('returns null for a map without spawns', () => {
    expect(arrivalPoint(new Map(), undefined, null, 'player')).toBeNull();
  });

  it('returns a copy, not the map or save object', () => {
    const p = arrivalPoint(spawns, undefined, saved, 'player');
    expect(p).not.toBe(saved);
  });
});

describe('enterPlace', () => {
  it('sets the place and the position', () => {
    const state = createState();
    enterPlace(state, 'bistro', { x: 152, y: 158 });
    expect(state.place).toBe('bistro');
    expect(state.position).toEqual({ x: 152, y: 158 });
  });

  it('clears the position when leaving for a door spawn not yet known', () => {
    const state = { ...createState(), position: { x: 1, y: 2 } };
    enterPlace(state, 'old_harbor', null);
    expect(state.place).toBe('old_harbor');
    expect(state.position).toBeNull();
  });
});
