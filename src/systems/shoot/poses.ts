import type { Shoot } from '../../content/schema';

type PoseDef = Shoot['poses'][number];

/** The pose the subject is in right now. `progress` runs from 0 (pose start) toward 1. */
export type PoseSample = {
  state: string;
  cue: string;
  quality: number;
  moves: boolean;
  progress: number;
  durationMs: number;
  /** `windup` is the telegraph before a pose (quality 0, not moving); `main` is the pose itself. */
  phase: 'windup' | 'main';
};

/** Plays an endless random sequence of poses, picked by weight, each with a random duration and an optional wind-up first. */
export class PoseTimeline {
  private def!: PoseDef; // set by begin() in the constructor
  private phase: 'windup' | 'main' = 'main';
  private duration = 0;
  private elapsed = 0;
  private readonly totalWeight: number;

  constructor(
    private readonly poses: Shoot['poses'],
    private readonly rng: () => number,
  ) {
    if (poses.length === 0) throw new Error('PoseTimeline needs at least one pose');
    this.totalWeight = poses.reduce((sum, p) => sum + p.weight, 0);
    this.begin();
  }

  update(dtMs: number): void {
    this.elapsed += Math.max(0, dtMs);
    while (this.elapsed >= this.duration) {
      this.elapsed -= this.duration;
      if (this.phase === 'windup') {
        this.phase = 'main';
        this.duration = this.rollRange(this.def.durationMs);
      } else {
        this.begin();
      }
    }
  }

  get current(): PoseSample {
    const { state } = this.def;
    const progress = this.elapsed / this.duration;
    if (this.phase === 'windup') {
      return { state, cue: this.def.windup!.cue, quality: 0, moves: false, progress, durationMs: this.duration, phase: 'windup' };
    }
    const { cue, quality, moves } = this.def;
    return { state, cue, quality, moves, progress, durationMs: this.duration, phase: 'main' };
  }

  /** Picks the next pose and starts its wind-up, or the pose itself when it has none. */
  private begin(): void {
    this.def = this.pick();
    if (this.def.windup) {
      this.phase = 'windup';
      this.duration = this.rollRange(this.def.windup.durationMs);
    } else {
      this.phase = 'main';
      this.duration = this.rollRange(this.def.durationMs);
    }
  }

  private pick(): PoseDef {
    let roll = this.rng() * this.totalWeight;
    for (const pose of this.poses) {
      roll -= pose.weight;
      if (roll < 0) return pose;
    }
    return this.poses[this.poses.length - 1]!;
  }

  private rollRange([min, max]: readonly [number, number]): number {
    return min + this.rng() * (max - min);
  }
}
