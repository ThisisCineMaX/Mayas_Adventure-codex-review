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
};

/** Plays an endless random sequence of poses, picked by weight, each with a random duration. */
export class PoseTimeline {
  private def: PoseDef;
  private duration: number;
  private elapsed = 0;
  private readonly totalWeight: number;

  constructor(
    private readonly poses: Shoot['poses'],
    private readonly rng: () => number,
  ) {
    if (poses.length === 0) throw new Error('PoseTimeline needs at least one pose');
    this.totalWeight = poses.reduce((sum, p) => sum + p.weight, 0);
    this.def = this.pick();
    this.duration = this.rollDuration(this.def);
  }

  update(dtMs: number): void {
    this.elapsed += Math.max(0, dtMs);
    while (this.elapsed >= this.duration) {
      this.elapsed -= this.duration;
      this.def = this.pick();
      this.duration = this.rollDuration(this.def);
    }
  }

  get current(): PoseSample {
    const { state, cue, quality, moves } = this.def;
    return { state, cue, quality, moves, progress: this.elapsed / this.duration, durationMs: this.duration };
  }

  private pick(): PoseDef {
    let roll = this.rng() * this.totalWeight;
    for (const pose of this.poses) {
      roll -= pose.weight;
      if (roll < 0) return pose;
    }
    return this.poses[this.poses.length - 1]!;
  }

  private rollDuration(pose: PoseDef): number {
    const [min, max] = pose.durationMs;
    return min + this.rng() * (max - min);
  }
}
