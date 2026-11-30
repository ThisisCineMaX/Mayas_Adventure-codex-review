import { describe, expect, it } from 'vitest';
import type { Shoot } from '../../content/schema';
import { clampFrame } from './geometry';
import { framingScore, scoreShot, starsFor, timingScore } from './scoring';

const scoring: Shoot['scoring'] = {
  weights: { framing: 0.5, timing: 0.5 },
  framing: { thirds: 0.5, fill: 0.5, idealFill: 0.4 },
  thresholds: { two: 0.6, three: 0.82 },
};
const frame = { x: 0, y: 0, w: 300, h: 200 };
// 120×200 = 24000 = 0.4 × frame area; focus sits on the top-left thirds point (100, 66.67).
const box = { x: 40, y: 0, w: 120, h: 200 };
const focus = { x: 100, y: 200 / 3 };
const peak = { quality: 1, progress: 0.5 };

describe('scoreShot', () => {
  it('scoreShot miss: subject fully outside the frame is 0 stars', () => {
    const r = scoreShot(frame, { x: 400, y: 0, w: 120, h: 200 }, { x: 460, y: 66 }, peak, scoring);
    expect(r.stars).toBe(0);
    expect(r.framing).toBe(0);
  });

  it('a miss is worth nothing even when the pose timing is perfect', () => {
    const r = scoreShot(frame, { x: 400, y: 0, w: 120, h: 200 }, { x: 460, y: 66 }, peak, scoring);
    expect(r.total).toBe(0);
  });

  it('perfect shot scores ~1 and 3 stars', () => {
    const r = scoreShot(frame, box, focus, peak, scoring);
    expect(r.framing).toBeCloseTo(1, 5);
    expect(r.timing).toBe(1);
    expect(r.total).toBeCloseTo(1, 5);
    expect(r.stars).toBe(3);
  });

  it('half cut off caps framing at 0.25', () => {
    const half = { ...box, x: 300 - 60 };
    const f = framingScore(frame, half, { x: 270, y: 66 }, scoring.framing);
    expect(f.inFrame).toBeCloseTo(0.5, 5);
    expect(f.score).toBeLessThanOrEqual(0.25);
  });

  it('a good frame shot mid-blink is 1 star', () => {
    expect(scoreShot(frame, box, focus, { quality: 0, progress: 0.5 }, scoring).stars).toBe(1);
  });
});

describe('timingScore', () => {
  it('peaks mid-pose and scales with quality', () => {
    expect(timingScore(1, 0.5)).toBe(1);
    expect(timingScore(1, 0)).toBe(0.75);
    expect(timingScore(1, 1)).toBe(0.75);
    expect(timingScore(0, 0.5)).toBe(0);
    expect(timingScore(0.5, 0.5)).toBe(0.5);
  });
});

describe('starsFor', () => {
  it('stars at exact thresholds', () => {
    const t = scoring.thresholds;
    expect(starsFor(0.6, 1, t)).toBe(2);
    expect(starsFor(0.82, 1, t)).toBe(3);
    expect(starsFor(0.59, 1, t)).toBe(1);
    expect(starsFor(0.01, 0.1, t)).toBe(1);
    expect(starsFor(0.9, 0, t)).toBe(0);
  });
});

describe('clampFrame', () => {
  const bounds = { x: 0, y: 0, w: 640, h: 360 };

  it('keeps a frame dragged past each edge inside the bounds', () => {
    expect(clampFrame({ x: -50, y: 10, w: 100, h: 60 }, bounds)).toEqual({ x: 0, y: 10, w: 100, h: 60 });
    expect(clampFrame({ x: 600, y: 10, w: 100, h: 60 }, bounds)).toEqual({ x: 540, y: 10, w: 100, h: 60 });
    expect(clampFrame({ x: 10, y: -5, w: 100, h: 60 }, bounds)).toEqual({ x: 10, y: 0, w: 100, h: 60 });
    expect(clampFrame({ x: 10, y: 330, w: 100, h: 60 }, bounds)).toEqual({ x: 10, y: 300, w: 100, h: 60 });
  });

  it('centers a frame larger than the bounds', () => {
    expect(clampFrame({ x: 0, y: 0, w: 700, h: 400 }, bounds)).toEqual({ x: -30, y: -20, w: 700, h: 400 });
  });
});
