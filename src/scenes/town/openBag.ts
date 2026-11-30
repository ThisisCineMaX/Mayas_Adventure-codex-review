import type Phaser from 'phaser';

/** I while walking freely: pause Town, hide the HUD, show the bag. BagClosed brings everything back. */
export function openBag(scene: Phaser.Scene, giftTo: string | null): void {
  scene.scene.sleep('UI');
  scene.scene.pause();
  scene.scene.launch('Bag', { giftTo });
}
