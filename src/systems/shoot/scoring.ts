import type { Shoot } from '../../content/schema';
import type { Stars } from '../state';
import { intersectArea, type Point, type Rect } from './geometry';

export type ShotResult = { framing: number; timing: number; total: number; stars: Stars };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * How well the frame holds the subject: nothing cut off (squared, so cropping hurts),
 * the face near a rule-of-thirds point, and the subject filling about `idealFill` of the frame.
 */
export function framingScore(
  frame: Rect,
  box: Rect,
  focus: Point,
  cfg: Shoot['scoring']['framing'],
): { score: number; inFrame: number } {
  const visible = intersectArea(frame, box);
  const inFrame = clamp01(visible / (box.w * box.h));
  if (inFrame === 0) return { score: 0, inFrame: 0 };

  let nearest = Infinity;
  for (const fx of [1 / 3, 2 / 3]) {
    for (const fy of [1 / 3, 2 / 3]) {
      nearest = Math.min(nearest, Math.hypot(focus.x - (frame.x + frame.w * fx), focus.y - (frame.y + frame.h * fy)));
    }
  }
  const thirds = 1 - Math.min(1, nearest / (0.25 * Math.hypot(frame.w, frame.h)));
  const fillRatio = visible / (frame.w * frame.h);
  const fill = 1 - Math.min(1, Math.abs(fillRatio - cfg.idealFill) / cfg.idealFill);
  const weightSum = cfg.thirds + cfg.fill;
  const composition = weightSum > 0 ? (cfg.thirds * thirds + cfg.fill * fill) / weightSum : 1;
  return { score: clamp01(inFrame * inFrame * composition), inFrame };
}

/** Pose quality, full value mid-pose and 75% at the very start or end of it. */
export function timingScore(quality: number, progress: number): number {
  return clamp01(quality * (0.75 + 0.25 * (1 - Math.abs(2 * clamp01(progress) - 1))));
}

/** 0 only for a total miss; otherwise at least 1 star. */
export function starsFor(total: number, inFrame: number, thresholds: Shoot['scoring']['thresholds']): Stars {
  if (inFrame <= 0) return 0;
  if (total >= thresholds.three) return 3;
  if (total >= thresholds.two) return 2;
  return 1;
}

/** True when shot a beats shot b: more stars first, then the higher score. */
export function isBetterShot(a: { stars: Stars; score: number }, b: { stars: Stars; score: number }): boolean {
  return a.stars !== b.stars ? a.stars > b.stars : a.score > b.score;
}

export function scoreShot(
  frame: Rect,
  box: Rect,
  focus: Point,
  pose: { quality: number; progress: number },
  scoring: Shoot['scoring'],
): ShotResult {
  const { score: framing, inFrame } = framingScore(frame, box, focus, scoring.framing);
  const timing = timingScore(pose.quality, pose.progress);
  const w = scoring.weights;
  const weightSum = w.framing + w.timing;
  // A miss is worth nothing: perfect timing on an empty frame must never outscore a real shot.
  const total = inFrame > 0 && weightSum > 0 ? clamp01((w.framing * framing + w.timing * timing) / weightSum) : 0;
  return { framing, timing, total, stars: starsFor(total, inFrame, scoring.thresholds) };
}
