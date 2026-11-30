import Phaser from 'phaser';
import type { Stars } from '../systems/state';

/** Delay between one star popping in and the next (ms); sound effects use the same stagger. */
export const STAR_STAGGER_MS = 120;

/** Three stars that pop in one by one: filled for earned, hollow for missed. */
export class StarRating {
  private readonly texts: Phaser.GameObjects.Text[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly size = 28,
    private readonly depth = 900,
    private readonly stagger = STAR_STAGGER_MS,
  ) {}

  show(stars: Stars, x: number, y: number): void {
    this.clear();
    const gap = this.size * 1.2;
    for (let i = 0; i < 3; i++) {
      const earned = i < stars;
      const t = this.scene.add
        .text(x + (i - 1) * gap, y, earned ? '★' : '☆', {
          fontFamily: 'sans-serif',
          fontSize: `${this.size}px`,
          color: earned ? '#FFE066' : '#6E6E7A',
          stroke: '#1A1A1F',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(this.depth)
        .setScale(0);
      this.scene.tweens.add({ targets: t, scale: 1, duration: 180, delay: i * this.stagger, ease: 'Back.Out' });
      this.texts.push(t);
    }
  }

  clear(): void {
    for (const t of this.texts) t.destroy();
    this.texts.length = 0;
  }
}
