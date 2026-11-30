import Phaser from 'phaser';
import type { Direction, Npc, Sprite } from '../content/schema';

/** A standing NPC in town: immovable body at the feet, tinted placeholder, "!" prompt when Maya can talk. */
export class NpcSprite extends Phaser.Physics.Arcade.Sprite {
  readonly npcId: string;
  private readonly prompt: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    npc: Npc,
    private readonly sprite: Sprite,
  ) {
    super(scene, x, y, sprite.texture, 0);
    this.npcId = npc.id;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(sprite.body.w, sprite.body.h, false);
    body.setOffset(sprite.body.offsetX, sprite.body.offsetY);
    body.setImmovable(true);
    body.pushable = false;
    if (npc.tint) this.setTint(parseInt(npc.tint.slice(1), 16));
    this.setDepth(y);
    this.face('down');

    this.prompt = scene.add
      .text(x, y - sprite.frameHeight - 4, '!', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#FFE066',
        stroke: '#1A1A1F',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(20000)
      .setVisible(false);
    scene.tweens.add({ targets: this.prompt, y: this.prompt.y - 3, duration: 400, yoyo: true, repeat: -1 });
  }

  showPrompt(on: boolean): void {
    this.prompt.setVisible(on);
  }

  face(direction: Direction): void {
    this.play(`${this.sprite.id}:idle-${direction}`, true);
  }
}
