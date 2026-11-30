import type { Point } from './geometry';

/** Length of the closed loop through every point and back to the first. */
export function pathLength(path: Point[]): number {
  let total = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[i]!;
    const b = path[(i + 1) % path.length]!;
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return total;
}

/** The point `distance` along the closed loop. Distances wrap, including negative ones. */
export function pathPosition(path: Point[], distance: number): Point {
  const first = path[0];
  if (!first) throw new Error('pathPosition needs at least one point');
  const total = pathLength(path);
  if (total === 0) return { x: first.x, y: first.y };
  let d = ((distance % total) + total) % total;
  for (let i = 0; i < path.length; i++) {
    const a = path[i]!;
    const b = path[(i + 1) % path.length]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (d <= len && len > 0) {
      const t = d / len;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    d -= len;
  }
  return { x: first.x, y: first.y };
}
