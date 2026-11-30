import type { Shoot } from '../../content/schema';
import { isBetterShot, type ShotResult } from './scoring';

/** Counts the shots of one shoot and keeps the best one. */
export class ShootSession {
  private readonly taken: ShotResult[] = [];
  private readonly maxShots: number;

  constructor(shoot: Shoot) {
    this.maxShots = shoot.shots;
  }

  takeShot(result: ShotResult): void {
    if (this.done) throw new Error('no shots left in this shoot');
    this.taken.push(result);
  }

  get shotsLeft(): number {
    return this.maxShots - this.taken.length;
  }

  get done(): boolean {
    return this.shotsLeft <= 0;
  }

  get shots(): readonly ShotResult[] {
    return this.taken;
  }

  get best(): ShotResult | null {
    return this.taken.reduce<ShotResult | null>((best, s) => (!best || isBetterShot({ stars: s.stars, score: s.total }, { stars: best.stars, score: best.total }) ? s : best), null);
  }
}
