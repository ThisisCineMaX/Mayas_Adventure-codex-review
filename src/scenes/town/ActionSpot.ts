import Phaser from 'phaser';

const PROMPT_Y = 40;

/** A map action (bed, scandal board): no sprite of its own, just the same "!" prompt NPCs show. */
export class ActionSpot {
  private readonly prompt: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    readonly x: number,
    readonly y: number,
    readonly action: string,
  ) {
    this.prompt = scene.add
      .text(x, y - PROMPT_Y, '!', {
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
}
