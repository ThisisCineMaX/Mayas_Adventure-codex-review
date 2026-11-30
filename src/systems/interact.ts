import type { Direction } from '../content/schema';
import type { Point } from './shoot/geometry';

const FACING: Record<Direction, Point> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/**
 * The nearest NPC within `range` (feet to feet) that is in front of Maya:
 * anywhere in the half-plane she faces, so a diagonal neighbour still counts.
 */
export function findInteractTarget(
  player: Point,
  facing: Direction,
  npcs: { id: string; x: number; y: number }[],
  range: number,
): string | null {
  const f = FACING[facing];
  let best: { id: string; dist: number } | null = null;
  for (const npc of npcs) {
    const dx = npc.x - player.x;
    const dy = npc.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range || dx * f.x + dy * f.y <= 0) continue;
    if (!best || dist < best.dist) best = { id: npc.id, dist };
  }
  return best?.id ?? null;
}
