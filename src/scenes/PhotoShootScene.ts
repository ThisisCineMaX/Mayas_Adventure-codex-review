import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { GameEvents, type ShootFinished } from '../game/events';

/** Stub until Task 8: shows the shoot id, Esc returns to town. */
export class PhotoShootScene extends Phaser.Scene {
  private shootId = '';

  constructor() {
    super('PhotoShoot');
  }

  init(data: { shootId: string }): void {
    this.shootId = data.shootId;
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, `PHOTO SHOOT: ${this.shootId}\n(Esc to leave)`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#F4ECD8',
        align: 'center',
      })
      .setOrigin(0.5);
    this.input.keyboard!.once('keydown-ESC', () => {
      const payload: ShootFinished = { shootId: this.shootId };
      this.scene.stop();
      this.game.events.emit(GameEvents.ShootFinished, payload);
    });
  }
}
