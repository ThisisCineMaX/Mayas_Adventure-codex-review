import type Phaser from 'phaser';

/** A dialogue asked for a shop: pause Town, hide the HUD, show the shop. ShopClosed brings everything back. */
export function openShop(scene: Phaser.Scene, shopId: string): void {
  scene.scene.sleep('UI');
  scene.scene.pause();
  scene.scene.launch('Shop', { shopId });
}

/** J (or the corkboard): pause Town, hide the HUD, show the scandal board. BoardClosed brings everything back. */
export function openBoard(scene: Phaser.Scene): void {
  scene.scene.sleep('UI');
  scene.scene.pause();
  scene.scene.launch('Board');
}
