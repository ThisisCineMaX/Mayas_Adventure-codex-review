import type { Direction } from '../content/schema';

export type MoveInput = { up: boolean; down: boolean; left: boolean; right: boolean };

/** Turns held keys into a velocity (same speed diagonally) and the direction to face. */
export function moveVector(
  input: MoveInput,
  speed: number,
  prevFacing: Direction,
): { vx: number; vy: number; facing: Direction; moving: boolean } {
  const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx === 0 && dy === 0) return { vx: 0, vy: 0, facing: prevFacing, moving: false };

  const horizontal: Direction | null = dx < 0 ? 'left' : dx > 0 ? 'right' : null;
  const vertical: Direction | null = dy < 0 ? 'up' : dy > 0 ? 'down' : null;
  let facing: Direction;
  if (horizontal && vertical) facing = prevFacing === horizontal || prevFacing === vertical ? prevFacing : horizontal;
  else facing = (horizontal ?? vertical)!;

  const scale = speed / Math.hypot(dx, dy);
  return { vx: dx * scale, vy: dy * scale, facing, moving: true };
}
