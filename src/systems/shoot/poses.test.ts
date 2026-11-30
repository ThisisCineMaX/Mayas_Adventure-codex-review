import { describe, expect, it } from 'vitest';
import type { Shoot } from '../../content/schema';
import { createRng } from '../rng';
import { loadContent } from '../../content/registry';
import { PoseTimeline, type PoseSample } from './poses';

const poses: Shoot['poses'] = [
  {
    state: 'pose',
    cue: 'P',
    quality: 1,
    durationMs: [900, 1400],
    weight: 3,
    moves: false,
    windup: { cue: 'wP', durationMs: [350, 500] },
  },
  { state: 'fidget', cue: 'F', quality: 0.5, durationMs: [600, 1000], weight: 2, moves: true },
  { state: 'blink', cue: 'B', quality: 0, durationMs: [150, 250], weight: 2, moves: false },
  { state: 'sneeze', cue: 'S', quality: 0, durationMs: [400, 600], weight: 1, moves: false },
];

/** Jumps to the start of the next phase and returns the phase that was current. */
function nextPhase(t: PoseTimeline): PoseSample {
  const c = t.current;
  t.update(c.durationMs);
  return c;
}

/** Skips wind-ups: returns the next `main` phase and moves to the phase after it. */
function nextPose(t: PoseTimeline): PoseSample {
  let c = nextPhase(t);
  for (let i = 0; c.phase !== 'main'; i++) {
    if (i > 5) throw new Error('no main phase found');
    c = nextPhase(t);
  }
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

  it('a pose with a wind-up plays windup then main with the same state', () => {
    const t = new PoseTimeline(poses, createRng(11));
    let seen = 0;
    for (let i = 0; i < 300; i++) {
      const a = nextPhase(t);
      const def = poses.find((p) => p.state === a.state)!;
      if (a.phase === 'windup') {
        seen++;
        expect(def.windup).toBeDefined();
        expect(a.cue).toBe(def.windup!.cue);
        expect(a.quality).toBe(0);
        expect(a.moves).toBe(false);
        expect(a.progress).toBe(0);
        expect(a.durationMs).toBeGreaterThanOrEqual(def.windup!.durationMs[0]);
        expect(a.durationMs).toBeLessThanOrEqual(def.windup!.durationMs[1]);
        const b = t.current;
        expect(b.phase).toBe('main');
        expect(b.state).toBe(a.state);
        expect(b.cue).toBe(def.cue);
        expect(b.quality).toBe(def.quality);
      } else if (!def.windup) {
        // no wind-up: a main phase can follow any phase, never preceded by its own windup
        expect(a.cue).toBe(def.cue);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('poses without a wind-up go straight to main', () => {
    const nowind: Shoot['poses'] = poses.map(({ windup: _w, ...rest }) => rest);
    const t = new PoseTimeline(nowind, createRng(2));
    for (let i = 0; i < 100; i++) expect(nextPhase(t).phase).toBe('main');
  });

  it('same seed gives the same phase sequence', () => {
    const a = new PoseTimeline(poses, createRng(21));
    const b = new PoseTimeline(poses, createRng(21));
    const seq = (t: PoseTimeline) => Array.from({ length: 40 }, () => nextPhase(t)).map((c) => `${c.state}/${c.phase}/${c.durationMs}`);
    expect(seq(a)).toEqual(seq(b));
  });

  it('a 250 ms reaction after the cue usually catches the pose', () => {
    const shoot = loadContent().shoots.get('samantha_hot_buns')!;
    const t = new PoseTimeline(shoot.poses, createRng(123));
    let trials = 0;
    let caught = 0;
    for (let i = 0; i < 3000; i++) {
      const c = t.current;
      if (c.phase === 'main' && c.state === 'pose') {
        trials++;
        t.update(250);
        const after = t.current;
        if (after.phase === 'main' && after.state === 'pose' && after.progress < 1) caught++;
        t.update(c.durationMs - 250); // finish this phase
      } else {
        t.update(c.durationMs);
      }
    }
    expect(trials).toBeGreaterThan(100);
    expect(caught / trials).toBeGreaterThanOrEqual(0.9);
  });
});
