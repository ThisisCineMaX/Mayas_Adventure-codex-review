import type { GameState } from './state';

type Point = { x: number; y: number };

/**
 * Where Maya starts in a place: the named spawn (a door), else her saved position, else the start spawn.
 * A map without the start spawn (a hand-edited save naming an interior) falls back to its first spawn.
 * Null only when the map has no spawn at all.
 */
export function arrivalPoint(
  spawns: ReadonlyMap<string, Point>,
  spawn: string | undefined,
  position: Point | null,
  startSpawn: string,
): Point | null {
  if (spawn === undefined && position) return { ...position };
  const point = spawns.get(spawn ?? startSpawn) ?? spawns.values().next().value;
  return point ? { ...point } : null;
}

/** Records the place Maya is in and where she stands; null while she is on her way through a door. */
export function enterPlace(state: GameState, place: string, position: Point | null): void {
  state.place = place;
  state.position = position ? { ...position } : null;
}
