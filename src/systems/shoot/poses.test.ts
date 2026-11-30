import { describe, expect, it } from 'vitest';
import type { Shoot } from '../../content/schema';
import { createRng } from '../rng';
import { PoseTimeline, type PoseSample } from './poses';

const poses: Shoot['poses'] = [
  { state: 'pose', cue: 'P', quality: 1, durationMs: [900, 1400], weight: 3, moves: false },
  { state: 'fidget', cue: 'F', quality: 0.5, durationMs: [600, 1000], weight: 2, moves: true },
  { state: 'blink', cue: 'B', quality: 0, durationMs: [150, 250], weight: 2, moves: false },
  { state: 'sneeze', cue: 'S', quality: 0, durationMs: [400, 600], weight: 1, moves: false },
];

/** Jumps to the start of the next pose and returns the pose that was current. */
function nextPose(t: PoseTimeline): PoseSample {
  const c = t.current;
  t.update(c.durationMs);
  return c;
}

describe('PoseTimeline', () => {
  it('same seed gives the same 20 poses', () => {
    const a = new PoseTimeline(poses, createRng(7));
    const b = new PoseTimeline(poses, createRng(7));
    const seqA = Array.from({ length: 20 }, () => nextPose(a).state);
    expect(Array.from({ length: 20 }, () => nextPose(b).state)).toEqual(seqA);
  });

  it('every duration is within its range and every pose starts at progress 0', () => {
    const t = new PoseTimeline(poses, createRng(1));
    for (let i = 0; i < 500; i++) {
      const c = nextPose(t);
      const def = poses.find((p) => p.state === c.state)!;
      expect(c.progress).toBe(0);
      expect(c.durationMs).toBeGreaterThanOrEqual(def.durationMs[0]);
      expect(c.durationMs).toBeLessThanOrEqual(def.durationMs[1]);
      expect(c.quality).toBe(def.quality);
      expect(c.moves).toBe(def.moves);
      expect(c.cue).toBe(def.cue);
    }
  });

  it('picks poses in proportion to their weight', () => {
    const t = new PoseTimeline(poses, createRng(99));
    const counts: Record<string, number> = {};
    for (let i = 0; i < 10_000; i++) {
      const s = nextPose(t).state;
      counts[s] = (counts[s] ?? 0) + 1;
    }
    for (const p of poses) {
      expect(Math.abs((counts[p.state] ?? 0) / 10_000 - p.weight / 8)).toBeLessThan(0.03);
    }
  });

  it('progress goes from 0 toward 1 within a pose', () => {
    const t = new PoseTimeline(poses, createRng(3));
    const d = t.current.durationMs;
    t.update(d / 2);
    expect(t.current.progress).toBeCloseTo(0.5, 5);
    t.update(d / 4);
    expect(t.current.progress).toBeCloseTo(0.75, 5);
  });

  it('PoseTimeline handles a dt spanning many poses', () => {
    const t = new PoseTimeline(poses, createRng(5));
    expect(() => t.update(60_000)).not.toThrow();
    expect(t.current.progress).toBeGreaterThanOrEqual(0);
    expect(t.current.progress).toBeLessThan(1);
    expect(poses.map((p) => p.state)).toContain(t.current.state);
  });
});
