export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

export function intersectArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Keeps `frame` inside `bounds` on each axis; centers it on an axis where it is larger than the bounds. */
export function clampFrame(frame: Rect, bounds: Rect): Rect {
  const clampAxis = (pos: number, size: number, min: number, span: number) =>
    size >= span ? min + (span - size) / 2 : Math.min(Math.max(pos, min), min + span - size);
  return {
    x: clampAxis(frame.x, frame.w, bounds.x, bounds.w),
    y: clampAxis(frame.y, frame.h, bounds.y, bounds.h),
    w: frame.w,
    h: frame.h,
  };
}
