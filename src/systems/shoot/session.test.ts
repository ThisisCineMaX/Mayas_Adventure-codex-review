import { describe, expect, it } from 'vitest';
import { loadContent } from '../../content/registry';
import type { ShotResult } from './scoring';
import { ShootSession } from './session';

const shoot = loadContent().shoots.get('samantha_hot_buns')!;
const shot = (total: number): ShotResult => ({ framing: total, timing: total, total, stars: 1 });

describe('ShootSession', () => {
  it('is done after the 3 shots the shoot allows', () => {
    const s = new ShootSession(shoot);
    expect(s.shotsLeft).toBe(3);
    expect(s.best).toBeNull();
    s.takeShot(shot(0.2));
    s.takeShot(shot(0.3));
    expect(s.done).toBe(false);
    s.takeShot(shot(0.1));
    expect(s.done).toBe(true);
    expect(s.shotsLeft).toBe(0);
    expect(s.shots).toHaveLength(3);
  });

  it('best is the highest total, not the last', () => {
    const s = new ShootSession(shoot);
    s.takeShot(shot(0.2));
    s.takeShot(shot(0.9));
    s.takeShot(shot(0.5));
    expect(s.best?.total).toBe(0.9);
  });

  it('best prefers more stars over a higher total', () => {
    const s = new ShootSession(shoot);
    s.takeShot({ framing: 0.9, timing: 0, total: 0.43, stars: 1 });
    s.takeShot({ framing: 0, timing: 1, total: 0.5, stars: 0 });
    expect(s.best?.stars).toBe(1);
  });

  it('takeShot after done throws', () => {
    const s = new ShootSession(shoot);
    for (let i = 0; i < 3; i++) s.takeShot(shot(0.5));
    expect(() => s.takeShot(shot(0.5))).toThrow();
  });
});
