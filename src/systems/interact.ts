import type { Direction } from '../content/schema';
import type { Point } from './shoot/geometry';

/** Anything Maya can interact with: an NPC or a map action (bed, board), by its feet point. */
export type InteractTarget = { id: string; x: number; y: number };

const FACING: Record<Direction, Point> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/**
 * The nearest target within `range` (feet to feet) that is in front of Maya:
 * anywhere in the half-plane she faces, so a diagonal neighbour still counts.
 * NPCs and actions share one list and one rule; the caller's own fields come back untouched.
 */
export function findInteractTarget<T extends InteractTarget>(
  player: Point,
  facing: Direction,
  targets: T[],
  range: number,
): T | null {
  const f = FACING[facing];
  let best: { target: T; dist: number } | null = null;
  for (const target of targets) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range || dx * f.x + dy * f.y <= 0) continue;
    if (!best || dist < best.dist) best = { target, dist };
  }
  return best?.target ?? null;
}
