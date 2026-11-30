import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Ui } from '../content/schema';
import type { ShotResult } from '../systems/shoot/scoring';
import { StarRating } from './StarRating';

const DEPTH = 1000;

/** End-of-shoot card: the best shot's stars and Mr. Glorp's review. */
export class ShootResults {
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly stars: StarRating;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly ui: Ui,
  ) {
    this.stars = new StarRating(scene, 40, DEPTH + 1);
  }

  show(best: ShotResult, review: string, reviewer: string): void {
    const s = this.scene;
    const cx = GAME_WIDTH / 2;
    const text = (y: number, value: string, size: number, color: string, wrap = 0) =>
      s.add
        .text(cx, y, value, {
          fontFamily: 'monospace',
          fontSize: `${size}px`,
          color,
          align: 'center',
          wordWrap: wrap ? { width: wrap } : undefined,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH + 1);

    this.objects.push(
      s.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0e0e10, 0.75).setOrigin(0).setDepth(DEPTH),
      s.add.rectangle(cx, GAME_HEIGHT / 2, 460, 230, 0x1a1a1f, 1).setStrokeStyle(2, 0xf4ecd8).setDepth(DEPTH),
      text(GAME_HEIGHT / 2 - 92, this.ui.shoot.bestShot, 12, '#A9A9B3'),
      text(GAME_HEIGHT / 2 + 10, `"${review}"`, 13, '#F4ECD8', 400),
      text(GAME_HEIGHT / 2 + 50, `— ${reviewer}`, 12, '#D9666E'),
      text(GAME_HEIGHT / 2 + 92, this.ui.shoot.backToTown, 11, '#6E6E7A'),
    );
    this.stars.show(best.stars, cx, GAME_HEIGHT / 2 - 50);
  }
}
