import Phaser from 'phaser';
import type { Sprite } from '../content/schema';

/** Creates every animation in a sprite layout file, keyed "<spriteId>:<anim>" (e.g. "maya:walk-down"). */
export function registerAnimations(scene: Phaser.Scene, sprite: Sprite): void {
  for (const [name, anim] of Object.entries(sprite.animations)) {
    const key = `${sprite.id}:${name}`;
    if (scene.anims.exists(key)) continue;
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(sprite.texture, { frames: anim.frames }),
      frameRate: anim.fps,
      repeat: -1,
    });
  }
}
